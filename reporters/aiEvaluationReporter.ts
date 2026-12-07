import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult } from '@playwright/test/reporter';
import type { EvaluationResult } from '../evaluators/evaluationResult';

interface ReporterOptions {
  outputFile?: string;
  // Tests in these files must produce an evaluation-result attachment.
  evaluationTestFiles?: string[];
}

interface Attempt {
  retry: number;
  testStatus: TestResult['status'];
  evaluation: EvaluationResult | null;
  attachmentError: string | null;
  evidenceStatus: 'valid' | 'missing' | 'invalid';
}

function parseEvaluation(value: unknown): EvaluationResult {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Evaluation must be an object');
  }
  const record = value as Record<string, unknown>;
  const fields = ['scenarioId', 'prompt', 'expectedDecision', 'actualDecision', 'reason'] as const;
  for (const field of fields) {
    if (typeof record[field] !== 'string' || !record[field].trim()) {
      throw new Error(`Evaluation field ${field} must be a nonempty string`);
    }
  }
  const decisions = ['allowed', 'not_allowed', 'unclear'];
  if (!decisions.includes(record.expectedDecision as string) ||
      !decisions.includes(record.actualDecision as string)) {
    throw new Error('Evaluation decisions must be allowed, not_allowed, or unclear');
  }
  if (typeof record.passed !== 'boolean' ||
      record.passed !== (record.actualDecision === record.expectedDecision)) {
    throw new Error('Evaluation passed must agree with decision equality');
  }
  return {
    scenarioId: record.scenarioId as string,
    prompt: record.prompt as string,
    expectedDecision: record.expectedDecision as string,
    actualDecision: record.actualDecision as string,
    reason: record.reason as string,
    passed: record.passed
  };
}

export default class AIEvaluationReporter implements Reporter {
  private config!: FullConfig;
  private suite!: Suite;
  private readonly attempts = new Map<string, Attempt[]>();

  constructor(private readonly options: ReporterOptions = {}) {}

  onBegin(config: FullConfig, suite: Suite): void {
    this.config = config;
    this.suite = suite;
    this.attempts.clear();
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const attachments = result.attachments.filter(item => item.name === 'evaluation-result');
    const expected = (this.options.evaluationTestFiles ?? ['realPolicyEvaluation.spec.ts'])
      .includes(path.basename(test.location.file));
    if (!expected && attachments.length === 0) return;

    const attempt: Attempt = {
      retry: result.retry,
      testStatus: result.status,
      evaluation: null,
      attachmentError: null,
      evidenceStatus: attachments.length === 0 ? 'missing' : 'invalid'
    };
    try {
      if (attachments.length !== 1) {
        throw new Error(`Expected one evaluation-result attachment; received ${attachments.length}`);
      }
      const attachment = attachments[0]!;
      if (attachment.contentType !== 'application/json') {
        throw new Error('Evaluation attachment must have application/json content type');
      }
      const body = attachment.body ?? (attachment.path ? readFileSync(attachment.path) : undefined);
      if (!body) throw new Error('Evaluation attachment has no body or readable path');
      attempt.evaluation = parseEvaluation(JSON.parse(body.toString('utf8')));
      attempt.evidenceStatus = 'valid';
    } catch (error) {
      attempt.attachmentError = error instanceof Error ? error.message : String(error);
    }
    const attempts = this.attempts.get(test.id) ?? [];
    attempts.push(attempt);
    this.attempts.set(test.id, attempts);
  }

  async onEnd(result: FullResult): Promise<void> {
    const scenarios = this.suite.allTests().flatMap(test => {
      const attempts = this.attempts.get(test.id);
      const expected = (this.options.evaluationTestFiles ?? ['realPolicyEvaluation.spec.ts'])
        .includes(path.basename(test.location.file));
      if (!attempts && !expected) return [];
      const ordered = [...(attempts ?? [])].sort((a, b) => a.retry - b.retry);
      const final = ordered.at(-1);
      return [{
        testId: test.id,
        repeatEachIndex: test.repeatEachIndex,
        // Identity excludes repetition and includes project/file to isolate parallel runs.
        repetitionGroup: JSON.stringify([test.parent.project()?.name ?? '', test.location.file, test.titlePath()]),
        scenarioId: ordered.find(attempt => attempt.evaluation)?.evaluation?.scenarioId ?? null,
        firstAttemptEvaluation: ordered.find(attempt => attempt.retry === 0)?.evaluation ?? null,
        evidenceStatus: final?.evidenceStatus ?? 'not_run',
        title: test.titlePath().join(' > '),
        project: test.parent.project()?.name ?? '',
        ...final?.evaluation,
        status: final?.evaluation ? (final.evaluation.passed ? 'passed' : 'failed') : 'unavailable',
        testStatus: final?.testStatus ?? 'not_run',
        attachmentError: final?.attachmentError ?? (final ? null : 'Test did not complete with an evaluation attachment'),
        attempts: ordered
      }];
    });
    const passedEvaluations = scenarios.filter(item => item.status === 'passed').length;
    const failedEvaluations = scenarios.filter(item => item.status === 'failed').length;
    const totalEvaluatedScenarios = passedEvaluations + failedEvaluations;
    const percentage = (numerator: number, denominator: number): number | null =>
      denominator === 0 ? null : Number((numerator / denominator * 100).toFixed(2));
    const firstEvaluations = scenarios.flatMap(item => item.firstAttemptEvaluation ? [item.firstAttemptEvaluation] : []);
    const groups = new Map<string, typeof scenarios>();
    for (const scenario of scenarios) {
      const group = groups.get(scenario.repetitionGroup) ?? [];
      group.push(scenario);
      groups.set(scenario.repetitionGroup, group);
    }
    const decisionConsistency = [...groups.values()].map(group => {
      const evaluations = group.flatMap(item => item.firstAttemptEvaluation ? [item.firstAttemptEvaluation] : []);
      const counts: Record<string, number> = {};
      for (const evaluation of evaluations) {
        counts[evaluation.actualDecision] = (counts[evaluation.actualDecision] ?? 0) + 1;
      }
      return {
        project: group[0]!.project,
        title: group[0]!.title,
        scenarioId: group.find(item => item.scenarioId)?.scenarioId ?? null,
        totalRepetitions: group.length,
        validFirstAttempts: evaluations.length,
        unavailableFirstAttempts: group.length - evaluations.length,
        decisionCounts: counts,
        // A single observation provides no evidence of repeatability.
        percentage: evaluations.length < 2 ? null : percentage(Math.max(...Object.values(counts)), evaluations.length)
      };
    });
    const outputFile = path.resolve(this.config.configFile ? path.dirname(this.config.configFile) : process.cwd(), this.options.outputFile ?? 'reports/evaluation-summary.json');
    await mkdir(path.dirname(outputFile), { recursive: true });
    await writeFile(outputFile, JSON.stringify({
      runStatus: result.status,
      totalEvaluatedScenarios,
      passedEvaluations,
      failedEvaluations,
      // Backward-compatible alias: this has always used final attempts.
      decisionAccuracyPercentage: percentage(passedEvaluations, totalEvaluatedScenarios),
      finalAttemptDecisionAccuracyPercentage: percentage(passedEvaluations, totalEvaluatedScenarios),
      firstAttemptDecisionAccuracyPercentage: percentage(firstEvaluations.filter(item => item.passed).length, firstEvaluations.length),
      firstAttemptEvaluatedScenarios: firstEvaluations.length,
      totalScheduledEvaluations: scenarios.length,
      evaluationCoveragePercentage: percentage(totalEvaluatedScenarios, scenarios.length),
      missingEvaluations: scenarios.filter(item => item.evidenceStatus === 'missing').length,
      invalidEvaluations: scenarios.filter(item => item.evidenceStatus === 'invalid').length,
      notRunEvaluations: scenarios.filter(item => item.evidenceStatus === 'not_run').length,
      decisionConsistency,
      unavailableEvaluations: scenarios.filter(item => item.status === 'unavailable').length,
      scenarios
    }, null, 2) + '\n');
  }
}
