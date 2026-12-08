// Mirrors backend common/exception/ErrorCode.java.
export type ErrorCode =
  | "INVALID_CREDENTIALS"
  | "INVALID_REFRESH_TOKEN"
  | "AUTHENTICATION_REQUIRED"
  | "INVALID_ACCESS_TOKEN"
  | "REFRESH_TOKEN_ALREADY_USED"
  | "SESSION_NOT_FOUND"
  | "ACCESS_DENIED"
  | "USER_ALREADY_EXISTS"
  | "USER_NOT_FOUND"
  | "AVATAR_NOT_FOUND"
  | "USER_OWNS_EVENTS"
  | "EVENT_NOT_FOUND"
  | "EVENT_ACCESS_DENIED"
  | "INVALID_EVENT"
  | "OWNERSHIP_TRANSFER_PENDING"
  | "TRANSFER_RECIPIENT_NOT_ACCEPTED"
  | "OWNERSHIP_TRANSFER_NOT_FOUND"
  | "VALIDATION_ERROR"
  | "INVALID_REQUEST"
  | "RESOURCE_NOT_FOUND"
  | "METHOD_NOT_ALLOWED"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "NOT_ACCEPTABLE"
  | "PAYLOAD_TOO_LARGE"
  | "INTERNAL_ERROR";

// Backend ErrorResponseDTO.
export interface ErrorResponse {
  code: ErrorCode;
  message: string;
}

// Backend ValidationErrorResponseDTO: field name → message, no top-level message.
export interface ValidationErrorResponse {
  code: "VALIDATION_ERROR";
  errors: Record<string, string>;
}

export type ApiErrorBody = ErrorResponse | ValidationErrorResponse;
