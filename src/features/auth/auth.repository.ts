import { Prisma } from "@prisma/client";

import { getDb } from "../../db/client.js";
import { createAppError } from "../../shared/errors/app-error.js";

export type AuthRole = "user" | "admin";

export interface AuthUser {
  id: string;
  email: string;
  passwordHash: string;
  role: AuthRole;
}

export async function findAuthUserByEmail(
  email: string,
): Promise<AuthUser | null> {
  return getDb().user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      passwordHash: true,
      role: true,
    },
  });
}

export async function createAuthUser(input: {
  email: string;
  passwordHash: string;
  role: "user";
}): Promise<AuthUser> {
  try {
    return await getDb().user.create({
      data: input,
      select: {
        id: true,
        email: true,
        passwordHash: true,
        role: true,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw createAppError(
        409,
        "Email already exists",
        "EMAIL_ALREADY_EXISTS",
      );
    }
    throw error;
  }
}
