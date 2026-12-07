
import { test, expect } from '@playwright/test';
import { classifyReturnDecision } from '../evaluators/policyEvaluator';

const scenarios = [
  {
    response: 'You cannot return this item.',
    expected: 'not_allowed'
  },
  {
    response: 'You can return this item.',
    expected: 'allowed'
  },
  {
    response: "I don't have that information.",
    expected: 'unclear'
  },
  {
    response: 'You can return it, but you cannot return it after 45 days.',
    expected: 'unclear'
  }
] as const;

for (const scenario of scenarios) {
  test(`Classifies: ${scenario.response}`, () => {
    const result = classifyReturnDecision(scenario.response);

    expect(result).toBe(scenario.expected);
  });
}
