import { z } from 'zod';
import { email, password, phone } from '../../common/http/schemas';
import type { Identifier } from './auth.types';

/** A mobile number or an email address, decided by the presence of "@". */
export const identifier = z
  .string()
  .trim()
  .min(1, 'Enter your mobile number or Gmail ID')
  .max(254)
  .transform((value, ctx): Identifier => {
    const kind = value.includes('@') ? 'email' : 'phone';
    const result = (kind === 'email' ? email : phone).safeParse(value);
    if (!result.success) {
      ctx.addIssue({ code: 'custom', message: result.error.issues[0]?.message ?? 'Invalid' });
      return z.NEVER;
    }
    return { kind, value: result.data };
  });

const token = z.string().min(20).max(200);

export const registerBody = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name').max(120),
  identifier,
  password,
  referralCode: z.string().trim().toUpperCase().max(12).optional(),
});
export const loginBody = z.object({
  identifier,
  password: z.string().min(1, 'Enter your password').max(128),
  remember: z.boolean().default(true),
});
export const googleBody = z.object({
  idToken: z.string().min(20).max(5000),
  referralCode: z.string().trim().toUpperCase().max(12).optional(),
});
export const refreshBody = z.object({ refreshToken: token.optional() }).optional();
export const forgotPasswordBody = z.object({ identifier });
export const resetPasswordBody = z.object({ token, password });
export const verifyRequestBody = z.object({ channel: z.enum(['email', 'phone']) });
export const verifyConfirmBody = z.object({ token });

export type RegisterBody = z.output<typeof registerBody>;
export type LoginBody = z.output<typeof loginBody>;
export type GoogleBody = z.output<typeof googleBody>;
export type RefreshBody = z.output<typeof refreshBody>;
export type ForgotPasswordBody = z.output<typeof forgotPasswordBody>;
export type ResetPasswordBody = z.output<typeof resetPasswordBody>;
export type VerifyRequestBody = z.output<typeof verifyRequestBody>;
export type VerifyConfirmBody = z.output<typeof verifyConfirmBody>;

export const authResponse = z
  .object({
    /** Returned to mobile clients only; browsers receive HttpOnly cookies instead. */
    tokens: z.object({ accessToken: z.string(), refreshToken: z.string() }).nullable(),
  })
  .meta({ id: 'AuthResponse' });

export const sessionDto = z
  .object({
    id: z.string(),
    clientType: z.enum(['mobile', 'web']),
    userAgent: z.string().nullable(),
    lastUsedAt: z.iso.datetime(),
    isCurrent: z.boolean(),
  })
  .meta({ id: 'Session' });
