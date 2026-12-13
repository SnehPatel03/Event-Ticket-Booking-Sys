import { createAppError } from "../../shared/errors/app-error.js";

import type { AuthUser } from "./auth.repository.js";

export interface AuthResult {
  user: Omit<AuthUser, "passwordHash">;
  token: string;
}

export interface AuthDependencies {
  findByEmail(email: string): Promise<AuthUser | null>;
  create(input: {
    email: string;
    passwordHash: string;
    role: "user";
  }): Promise<AuthUser>;
  hashPassword(password: string): Promise<string>;
  comparePassword(password: string, hash: string): Promise<boolean>;
  signToken(payload: { sub: string; role: AuthUser["role"] }): string;
}

export async function registerUser(
  dependencies: AuthDependencies,
  input: { email: string; password: string },
): Promise<AuthResult> {
  const existingUser = await dependencies.findByEmail(input.email);
  if (existingUser) {
    throw createAppError(
      409,
      "Email already exists",
      "EMAIL_ALREADY_EXISTS",
    );
  }

  const passwordHash = await dependencies.hashPassword(input.password);
  const user = await dependencies.create({
    email: input.email,
    passwordHash,
    role: "user",
  });

  return toAuthResult(dependencies, user);
}

export async function loginUser(
  dependencies: AuthDependencies,
  input: { email: string; password: string },
): Promise<AuthResult> {
  const user = await dependencies.findByEmail(input.email);
  if (
    !user ||
    !(await dependencies.comparePassword(input.password, user.passwordHash))
  ) {
    throw createAppError(
      401,
      "Invalid email or password",
      "INVALID_CREDENTIALS",
    );
  }

  return toAuthResult(dependencies, user);
}

function toAuthResult(
  dependencies: AuthDependencies,
  user: AuthUser,
): AuthResult {
  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    token: dependencies.signToken({ sub: user.id, role: user.role }),
  };
}
