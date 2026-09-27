import { API_ERROR_CODE, type ApiErrorCode } from "@trainerr/types";

// Every AppError may carry a stable `code`. Anything a client must RECOGNISE
// needs one (the message may be reworded, the code may not).
export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly errors?: unknown[],
    public readonly code?: ApiErrorCode,
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Bad Request", code?: ApiErrorCode, errors?: unknown[]) { super(message, 400, errors, code); }
}
export class ValidationError extends AppError {
  constructor(errors: unknown[], message = "Validation failed") { super(message, 400, errors, API_ERROR_CODE.VALIDATION_FAILED); }
}
export class UnauthorizedError extends AppError {
  constructor(message = "Unauthorized", code?: ApiErrorCode) { super(message, 401, undefined, code); }
}
export class ForbiddenError extends AppError {
  constructor(message = "Forbidden", code?: ApiErrorCode) { super(message, 403, undefined, code); }
}
export class NotFoundError extends AppError {
  constructor(message = "Not Found", code?: ApiErrorCode) { super(message, 404, undefined, code); }
}
export class ConflictError extends AppError {
  constructor(message = "Conflict", code?: ApiErrorCode) { super(message, 409, undefined, code); }
}
// 403 = "not allowed"; 429 = "not right now" (waiting helps).
export class TooManyRequestsError extends AppError {
  constructor(message = "Too Many Requests", code?: ApiErrorCode) { super(message, 429, undefined, code); }
}
export class InternalServerError extends AppError {
  constructor(message = "Internal Server Error", code?: ApiErrorCode) { super(message, 500, undefined, code); }
}
// An upstream dependency (another service, the queue) is unreachable.
export class ServiceUnavailableError extends AppError {
  constructor(message = "Service Unavailable", code?: ApiErrorCode) { super(message, 503, undefined, code); }
}
