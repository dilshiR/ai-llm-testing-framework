import { test, expect } from '@playwright/test';
import type { FullConfig, FullResult, Suite, TestCase, TestResult } from '@playwright/test/reporter';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import AIEvaluationReporter from '../reporters/aiEvaluationReporter';

const evaluation = {
  scenarioId: 'fixture', prompt: 'Fixture question', expectedDecision: 'allowed',
  actualDecision: 'not_allowed', reason: 'Fixture explanation', passed: false
};

// Drive reporter lifecycle events without making LLM calls or altering business assertions.
test('reports failures, invalid/missing attachments, paths, and retry history', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'ai-reporter-'));
  try {
    const tests = ['wrong', 'invalid', 'missing', 'retry', 'not-run', 'inconsistent', 'path'].map(id => ({
      id, location: { file: '/fixtures/realPolicyEvaluation.spec.ts' },
      titlePath: () => [id], parent: { project: () => ({ name: 'fixture' }) }
    } as unknown as TestCase));
    const reporter = new AIEvaluationReporter({ outputFile: path.join(directory, 'summary.json') });
    reporter.onBegin({ configFile: '/fixtures/playwright.config.ts' } as FullConfig,
      { allTests: () => tests } as Suite);
    const emit = (index: number, body: string | undefined, retry = 0, status = 'failed', file?: string) => {
      reporter.onTestEnd(tests[index]!, {
        retry, status,
        attachments: body === undefined && !file ? [] : [{
          name: 'evaluation-result', contentType: 'application/json',
          ...(file ? { path: file } : { body: Buffer.from(body!) })
        }]
      } as TestResult);
    };
    emit(0, JSON.stringify(evaluation));
    emit(1, '{bad JSON');
    emit(2, undefined);
    emit(3, JSON.stringify(evaluation));
    emit(3, JSON.stringify({ ...evaluation, actualDecision: 'allowed', passed: true }), 1, 'passed');
    emit(5, JSON.stringify({ ...evaluation, passed: true }));
    const attachmentPath = path.join(directory, 'attachment.json');
    await writeFile(attachmentPath, JSON.stringify(evaluation));
    emit(6, undefined, 0, 'failed', attachmentPath);
    await reporter.onEnd({ status: 'failed' } as FullResult);
    const summary = JSON.parse(await readFile(path.join(directory, 'summary.json'), 'utf8'));
    expect(summary).toMatchObject({
      totalEvaluatedScenarios: 3, passedEvaluations: 1, failedEvaluations: 2,
      decisionAccuracyPercentage: 33.33, unavailableEvaluations: 4
    });
    expect(summary.scenarios[0]).toMatchObject({ ...evaluation, status: 'failed' });
    expect(summary.scenarios[3].attempts).toHaveLength(2);
    expect(summary.scenarios[3].attempts[0].evaluation.passed).toBe(false);
    expect(summary.scenarios[4].testStatus).toBe('not_run');
    expect(summary.scenarios[5].attachmentError).toContain('decision equality');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('reports null accuracy when no valid evaluations exist', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'ai-reporter-'));
  try {
    const reporter = new AIEvaluationReporter({ outputFile: path.join(directory, 'summary.json') });
    reporter.onBegin({} as FullConfig, { allTests: () => [] } as unknown as Suite);
    await reporter.onEnd({ status: 'passed' } as FullResult);
    expect(JSON.parse(await readFile(path.join(directory, 'summary.json'), 'utf8')))
      .toMatchObject({ totalEvaluatedScenarios: 0, decisionAccuracyPercentage: null });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

// Explicit identities model repeated tests in two projects, delivered out of order.
test('isolates repetitions and projects; retries do not inflate consistency', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'ai-repeat-'));
  try {
    const tests = [
      ['a0', 'project-a', 0], ['a1', 'project-a', 1],
      ['a2', 'project-a', 2], ['b0', 'project-b', 0]
    ].map(([id, project, repeatEachIndex]) => ({
      id, repeatEachIndex, location: { file: '/fixtures/realPolicyEvaluation.spec.ts' },
      titlePath: () => [String(project), 'same scenario'],
      parent: { project: () => ({ name: project }) }
    } as unknown as TestCase));
    const reporter = new AIEvaluationReporter({ outputFile: path.join(directory, 'summary.json') });
    reporter.onBegin({} as FullConfig, { allTests: () => tests } as Suite);
    const emit = (index: number, actualDecision: string, retry = 0) => reporter.onTestEnd(tests[index]!, {
      retry, status: actualDecision === 'allowed' ? 'passed' : 'failed',
      attachments: [{ name: 'evaluation-result', contentType: 'application/json', body: Buffer.from(JSON.stringify({
        ...evaluation, actualDecision, passed: actualDecision === 'allowed'
      })) }]
    } as TestResult);
    emit(3, 'allowed');
    emit(1, 'not_allowed');
    emit(0, 'not_allowed');
    emit(1, 'allowed', 1);
    emit(2, 'allowed');
    await reporter.onEnd({ status: 'passed' } as FullResult);
    const summary = JSON.parse(await readFile(path.join(directory, 'summary.json'), 'utf8'));
    expect(summary).toMatchObject({
      totalScheduledEvaluations: 4, firstAttemptEvaluatedScenarios: 4,
      firstAttemptDecisionAccuracyPercentage: 50,
      finalAttemptDecisionAccuracyPercentage: 75,
      decisionAccuracyPercentage: 75, evaluationCoveragePercentage: 100
    });
    expect(summary.decisionConsistency).toHaveLength(2);
    expect(summary.decisionConsistency[0]).toMatchObject({
      project: 'project-a', totalRepetitions: 3, validFirstAttempts: 3,
      percentage: 66.67, decisionCounts: { not_allowed: 2, allowed: 1 }
    });
    expect(summary.decisionConsistency[1].percentage).toBeNull();
    expect(summary.scenarios.map((item: { repeatEachIndex: number }) => item.repeatEachIndex)).toEqual([0, 1, 2, 0]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('an invalid final retry never falls back to an earlier valid evaluation', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'ai-invalid-retry-'));
  try {
    const fixture = {
      id: 'one', repeatEachIndex: 0, location: { file: '/fixtures/realPolicyEvaluation.spec.ts' },
      titlePath: () => ['one'], parent: { project: () => ({ name: 'fixture' }) }
    } as unknown as TestCase;
    const reporter = new AIEvaluationReporter({ outputFile: path.join(directory, 'summary.json') });
    reporter.onBegin({} as FullConfig, { allTests: () => [fixture] } as Suite);
    for (const [retry, body] of [
      [0, JSON.stringify(evaluation)],
      [1, JSON.stringify({ ...evaluation, expectedDecision: 'banana', actualDecision: 'banana', passed: true })]
    ] as const) {
      reporter.onTestEnd(fixture, { retry, status: 'failed', attachments: [{
        name: 'evaluation-result', contentType: 'application/json', body: Buffer.from(body)
      }] } as TestResult);
    }
    await reporter.onEnd({ status: 'failed' } as FullResult);
    const summary = JSON.parse(await readFile(path.join(directory, 'summary.json'), 'utf8'));
    expect(summary).toMatchObject({
      firstAttemptDecisionAccuracyPercentage: 0, finalAttemptDecisionAccuracyPercentage: null,
      invalidEvaluations: 1, unavailableEvaluations: 1, evaluationCoveragePercentage: 0
    });
    expect(summary.scenarios[0].scenarioId).toBe('fixture');
    expect(summary.scenarios[0].attempts).toHaveLength(2);
    expect(summary.scenarios[0].status).toBe('unavailable');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
