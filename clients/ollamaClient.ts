import { APIRequestContext } from '@playwright/test';

export async function askAI(
  request: APIRequestContext,
  prompt: string
): Promise<string> {

  const response = await request.post(
    'http://localhost:11434/api/generate',
    {
      data: {
        model: 'llama3.2:1b',
        prompt,
        stream: false
      },
      timeout: 60000
    }
  );

  if (!response.ok()) {
    throw new Error(`Ollama API failed: ${response.status()}`);
  }

  const result = await response.json();

  return result.response;
}