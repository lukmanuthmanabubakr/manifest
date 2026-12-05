// The AI answered, but not in the form we require. Worth asking again.
export class InvalidAnswerError extends Error {
  override name = 'InvalidAnswerError';
}