import { z } from "zod";
export const loginSchema = z.object({ email: z.string().trim().email("Enter a valid email."), password: z.string().min(1, "Enter your password.") });
export const signupSchema = loginSchema.extend({
  full_name: z.string().trim().min(2, "Enter your name.").max(80),
  password: z.string().min(8, "Use at least 8 characters.").max(72),
});
export const orgSchema = z.object({ name: z.string().trim().min(2, "Name is too short.").max(60) });
