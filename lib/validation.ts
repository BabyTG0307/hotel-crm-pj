import { ValidationError } from "./errors";

export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ValidationError("Request body must be an object");
  }
  return value as Record<string, unknown>;
}

export function text(value: unknown, field: string, max = 255) {
  if (typeof value !== "string" || !value.trim()) throw new ValidationError(`${field} is required`);
  const result = value.trim();
  if (result.length > max) throw new ValidationError(`${field} must be at most ${max} characters`);
  return result;
}

export function email(value: unknown) {
  const result = text(value, "email", 255).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) throw new ValidationError("email is invalid");
  return result;
}

export function integer(value: unknown, field: string, min = 0) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min) {
    throw new ValidationError(`${field} must be an integer greater than or equal to ${min}`);
  }
  return value;
}

export function numberValue(value: unknown, field: string, min = 0) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min) {
    throw new ValidationError(`${field} must be a number greater than or equal to ${min}`);
  }
  return value;
}

export function booleanValue(value: unknown, field: string) {
  if (typeof value !== "boolean") throw new ValidationError(`${field} must be a boolean`);
  return value;
}

export function dateValue(value: unknown, field: string) {
  if (typeof value !== "string" || !value.trim()) throw new ValidationError(`${field} is required`);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new ValidationError(`${field} must be a valid date`);
  return date;
}
