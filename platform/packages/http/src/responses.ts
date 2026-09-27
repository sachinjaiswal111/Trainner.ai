import type { Response } from "express";
import type { ApiErrorCode } from "@trainerr/types";

export class ApiSuccessResponse<T = unknown> {
  public readonly success = true as const;
  constructor(public readonly message: string, public readonly data: T) {}

  send(res: Response, statusCode = 200): void {
    res.status(statusCode).json({ success: this.success, message: this.message, data: this.data });
  }
}

export class ApiErrorResponse {
  public readonly success = false as const;
  constructor(
    public readonly message: string,
    public readonly errors?: unknown[],
    public readonly statusCode = 500,
    public readonly code?: ApiErrorCode,
  ) {}

  send(res: Response): void {
    res.status(this.statusCode).json({
      success: this.success,
      ...(this.code ? { code: this.code } : {}), // omitted, not null, when absent
      message: this.message,
      ...(this.errors ? { errors: this.errors } : {}),
    });
  }
}
