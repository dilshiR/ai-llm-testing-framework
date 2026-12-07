import { test, expect } from '@playwright/test';
import { askAI } from '../clients/ollamaClient';

test('AI should answer a basic math question', async ({ request }) => {

  const response = await askAI(
    request,
    'What is 10 + 5? Answer with only the number.'
  );

  console.log('AI Response:', response);

  expect(response.trim()).toBe('15');

});