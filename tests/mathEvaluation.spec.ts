import { test, expect } from '@playwright/test';
import { askAI } from '../clients/ollamaClient';
import mathPrompts from '../datasets/mathPrompts.json';

test.describe('LLM Mathematics Evaluation', () => {

  for (const testCase of mathPrompts) {

    test(`${testCase.id}: ${testCase.prompt}`, async ({ request }) => {

      const response = await askAI(request, testCase.prompt);

      console.log(`Test: ${testCase.id}`);
      console.log(`Expected: ${testCase.expected}`);
      console.log(`Actual: ${response}`);

      expect(response.trim()).toBe(testCase.expected);

    });

  }

});