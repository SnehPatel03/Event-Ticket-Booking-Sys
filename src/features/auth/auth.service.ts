import { AppError } from "../../shared/errors/app-error.js";

import type { AuthRepository, AuthUser } from "./auth.repository.js";
import type { PasswordHasher } from "./password-hasher.js";
import type { TokenService } from "./token-service.js";

export interface AuthResult {
  user: Omit<AuthUser, "passwordHash">;
  token: string;
}

export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async register(input: {
    email: string;
    password: string;
  }): Promise<AuthResult> {
    const existingUser = await this.repository.findByEmail(input.email);
    if (existingUser) {
      throw new AppError(
        409,
        "Email already exists",
        "EMAIL_ALREADY_EXISTS",
      );
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = await this.repository.create({
      email: input.email,
      passwordHash,
      role: "user",
    });

    return this.toAuthResult(user);
  }

  async login(input: {
    email: string;
    password: string;
  }): Promise<AuthResult> {
    const user = await this.repository.findByEmail(input.email);
    if (
      !user ||
      !(await this.passwordHasher.compare(input.password, user.passwordHash))
    ) {
      throw new AppError(
        401,
        "Invalid email or password",
        "INVALID_CREDENTIALS",
      );
    }

    return this.toAuthResult(user);
  }

  private toAuthResult(user: AuthUser): AuthResult {
    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      token: this.tokenService.sign({ sub: user.id, role: user.role }),
    };
  }
}
