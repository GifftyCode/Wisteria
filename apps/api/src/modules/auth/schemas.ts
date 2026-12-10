import { z } from "zod";

const email = z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address"));

const newPassword = z.string().min(10, "Use at least 10 characters").max(128);
const token = z.string().min(1).max(200);

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(100),
  email,
  password: newPassword,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(128),
});

export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({ token, password: newPassword });
export const verifyEmailSchema = z.object({ token });
