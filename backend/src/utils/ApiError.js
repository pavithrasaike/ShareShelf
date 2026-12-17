/**
 * Operational error with an HTTP status code. Thrown from controllers and
 * middleware, then turned into a standard JSON error by errorMiddleware.
 */
export class ApiError extends Error {
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
  }
}
