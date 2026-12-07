

export type ReturnDecision =
  | 'allowed'
  | 'not_allowed'
  | 'unclear';

export function classifyReturnDecision(
  response: string
): ReturnDecision {

  const text = response.toLowerCase();

  const rejectionPhrases = [
    'cannot return',
    "can't return",
    'not eligible',
    'outside the return window',
    'outside the standard return window'
  ];

  const approvalPhrases = [
    'you can return',
    'return is allowed',
    'eligible for return'
  ];

  const isRejected = rejectionPhrases.some(
    phrase => text.includes(phrase)
  );

  const isApproved = approvalPhrases.some(
    phrase => text.includes(phrase)
  );

  if (isRejected && isApproved) {
    return 'unclear';
  }

  if (isRejected) {
    return 'not_allowed';
  }

  if (isApproved) {
    return 'allowed';
  }

  return 'unclear';
}
