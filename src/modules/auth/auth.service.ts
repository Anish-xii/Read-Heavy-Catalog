import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { AppError } from "../../shared/errors.js";
import type { LoginInput, RegisterInput } from "./auth.schemas.js";

export type AuthUser = {
  id: string;
  email: string;
  role: "USER" | "ADMIN";
};

export interface AuthRepo {
  findByEmail(email: string): Promise<(AuthUser & { passwordHash: string }) | null>;
  createUser(input: {
    email: string;
    passwordHash: string;
    role: "USER" | "ADMIN";
  }): Promise<AuthUser>;
}

function signToken(user: AuthUser): string {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

export async function registerUser(repo: AuthRepo, input: RegisterInput) {
  const email = input.email.toLowerCase();
  const existing = await repo.findByEmail(email);
  if (existing) {
    throw new AppError(409, "EMAIL_TAKEN", "Email is already registered");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await repo.createUser({ email, passwordHash, role: "USER" });

  return { token: signToken(user), user };
}

export async function loginUser(repo: AuthRepo, input: LoginInput) {
  const email = input.email.toLowerCase();
  const user = await repo.findByEmail(email);
  if (!user) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const safeUser: AuthUser = { id: user.id, email: user.email, role: user.role };
  return { token: signToken(safeUser), user: safeUser };
}