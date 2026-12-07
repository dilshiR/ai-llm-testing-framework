export function evaluatePolicyDecision(
  response: string,
  expectedDecision: string
): boolean {
  const answer = JSON.parse(response.trim());

  return answer.decision === expectedDecision;
}