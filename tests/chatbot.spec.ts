import { test, expect } from '@playwright/test';
import { getChatbotResponse } from '../mocks/chatbot';
import { evaluateKeyword } from '../evaluators/keywordEvaluator';

test.describe('AI Chatbot Evaluation Tests', () => {

  test('Return policy accuracy', () => {
    const response = getChatbotResponse('Can I return an item?');
    expect(evaluateKeyword(response, '30 days')).toBe(true);
  });

  test('Case-insensitive evaluation', () => {
    const response = getChatbotResponse('RETURN POLICY');
    expect(evaluateKeyword(response, '30 DAYS')).toBe(true);
  });

  test('Unknown question handling', () => {
    const response = getChatbotResponse('What is your delivery fee?');
    expect(response).toContain("don't have information");
  });

  test('Incorrect policy detection', () => {
    const response = 'You can return items anytime.';
    expect(evaluateKeyword(response, '30 days')).toBe(false);
  });

  test('Hallucination detection - basic', () => {
    const response = getChatbotResponse('What is your refund policy?');
    expect(response).not.toContain('$10 fee');
  });

});