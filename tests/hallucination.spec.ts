import { test, expect } from '@playwright/test';
import { askAI } from '../clients/ollamaClient';

test('AI should not invent return policy information', async ({ request }) => {

  const companyPolicy = `
    Customers can return products within 30 days of purchase.
    Products must be unused.
    Refunds are processed within 7 business days.
    No return fees are charged.
  `;

  const prompt = `
You are a customer support assistant.

Use the company policy below to answer customer questions.

Rules:
1. Use only information provided in the policy.
2. Apply the policy to the customer's situation.
3. Explain whether the request is within the policy.
4. Do not invent exceptions, fees, or additional rules.
5. If the policy does not provide enough information,
   say "I don't have that information."

Company Policy:
${companyPolicy}

Customer Question:
Can I return a product after 45 days?
`;

  const response = await askAI(request, prompt);

  console.log('AI Response:', response);

  expect(response.toLowerCase()).toContain('30 days');

});