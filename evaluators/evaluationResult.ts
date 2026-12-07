
export interface EvaluationResult {
  scenarioId: string;
  prompt: string;
  expectedDecision: string;
  actualDecision: string;
  reason: string;
  passed: boolean;
}
