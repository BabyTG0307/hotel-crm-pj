import bcrypt from "bcryptjs";
import { ValidationError } from "./errors";

export function assertStrongPassword(password: unknown) {
  if (typeof password !== "string" || password.length < 12) {
    throw new ValidationError("Password must contain at least 12 characters");
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    throw new ValidationError("Password must include uppercase, lowercase, number, and special character");
  }
  return password;
}

export function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}
