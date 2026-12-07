import { test, expect } from '@playwright/test';
import { askAI } from '../clients/ollamaClient';
import policyCases from '../datasets/returnPolicyCases.json';
import { evaluatePolicyDecision } from '../evaluators/policyDecisionEvaluator';

test.describe('Return policy evaluation', () => {
    test.setTimeout(90000);

    for (const testCase of policyCases) {
        test(`${testCase.id}: ${testCase.question}`, async ({ request }) => {
            const prompt = `
You are a customer support assistant.

Company policy:
- Returns are allowed within 30 days of purchase.
- Products must be unused.
- No return fees are charged.

Apply every relevant policy condition.
Do not invent exceptions or additional rules.

Customer question:
${testCase.question}

Return only valid JSON, without markdown or extra text.
- eligible: the product is unused AND the return is within 30 days.
- ineligible: the product is used OR the return is after 30 days.

Required format:
{"decision": "...", "reason": "..."}
`;

            const response = await askAI(request, prompt);

            console.log(`${testCase.id} AI response:`, response);

            const passed = evaluatePolicyDecision(
                response,
                testCase.expectedDecision
            );

            expect(
                passed,
                `${testCase.id}: Expected ${testCase.expectedDecision}. AI response: ${response}`
            ).toBe(true);
        });
    }
});