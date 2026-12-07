
import { test, expect } from '@playwright/test';
import { askAI } from '../clients/ollamaClient';
import scenarios from '../datasets/policyPrompts.json';
import type { EvaluationResult } from '../evaluators/evaluationResult';

const companyPolicy = `
Customers can return products within 30 days of purchase.
Products must be unused.
Refunds are processed within 7 business days.
No return fees are charged.
`;

test.describe('Real LLM Policy Evaluation', () => {
    for (const scenario of scenarios) {
        test(scenario.id, async ({ request }, testInfo) => {

            const prompt = `
You are a customer support assistant.

Company Policy:
${companyPolicy}

Evaluate the customer's question using only the policy.


Rules:
1. Returns are allowed when the item is unused AND
   the number of days since purchase is 30 or less.
2. Returns are not allowed when more than 30 days
   have passed since purchase.
3. Returns are not allowed when the item is used.
4. If the policy does not provide enough information
   to determine eligibility, choose "unclear".
5. For unrelated questions, choose "unclear".
6. Do not invent additional policies or exceptions.
7. Return ONLY a valid JSON object.
8. Explain the decision using the relevant policy rule.


Required JSON format:
{
  "decision": "allowed | not_allowed | unclear",
  "reason": "Brief explanation"
}

Customer Question:
${scenario.question}
`;


            const response = await askAI(request, prompt);
            await testInfo.attach('ai-response', {
                body: response,
                contentType: 'text/plain'
            });

            const result = JSON.parse(response);

            const actualDecision = result.decision;

            expect(['allowed', 'not_allowed', 'unclear'])
                .toContain(actualDecision);

            expect(typeof result.reason).toBe('string');
            expect(result.reason.trim().length).toBeGreaterThan(0);


            console.log(`Scenario: ${scenario.id}`);
            console.log(`AI Response: ${response}`);
            console.log(`Expected: ${scenario.expected}`);
            console.log(`Actual: ${actualDecision}`);

            const evaluationResult: EvaluationResult = {
                scenarioId: scenario.id,
                prompt: scenario.question,
                expectedDecision: scenario.expected,
                actualDecision,
                reason: result.reason,
                passed: actualDecision === scenario.expected
            };

            console.log('Evaluation Result:', evaluationResult);
            await testInfo.attach('evaluation-result', {
                body: JSON.stringify(evaluationResult, null, 2),
                contentType: 'application/json'
            });

            expect(actualDecision).toBe(scenario.expected);

        });

    }
});
