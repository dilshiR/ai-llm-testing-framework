import { test, expect } from '@playwright/test';
import { evaluatePolicyDecision } from '../evaluators/policyDecisionEvaluator';

test('Accepts the correct decision', () => {
  const response =
    '{"decision":"eligible","reason":"Unused and within 30 days."}';

  expect(evaluatePolicyDecision(response, 'eligible')).toBe(true);
});

test('Rejects the wrong decision', () => {
  const response =
    '{"decision":"ineligible","reason":"The product is used."}';

  expect(evaluatePolicyDecision(response, 'eligible')).toBe(false);
});

test('Rejects the observed incorrect AI response', () => {
  const response =
    '{"decision":" ineligible","reason":"Product is used or return is after 30 days."}';

  expect(evaluatePolicyDecision(response, 'eligible')).toBe(false);
});