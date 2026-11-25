import { z } from '@hono/zod-openapi';

/** Stored trimmed; compared case-insensitively via `lower()`. */
export const EmailSchema = z.email().trim().max(254);

/** No length check on the password: a mismatch must look like any other failed login. */
export const LoginSchema = z.object({ email: EmailSchema, password: z.string() });

export type Login = z.infer<typeof LoginSchema>;

export const LINK_PURPOSES = ['setup', 'invite', 'reset'] as const;

export type LinkPurpose = (typeof LINK_PURPOSES)[number];

export const PasswordSchema = z.string().min(15).max(256);

const LinkPurposeSchema = z.enum(LINK_PURPOSES);

export const SetupStatusSchema = z.object({ required: z.boolean() }).openapi('SetupStatus');

export type SetupStatus = z.infer<typeof SetupStatusSchema>;

export const LinkQuerySchema = z.object({ purpose: LinkPurposeSchema });

export const LinkInfoSchema = z
  .object({ email: EmailSchema.nullable().openapi({ description: 'null for setup' }) })
  .openapi('LinkInfo');

export type LinkInfo = z.infer<typeof LinkInfoSchema>;

export const RedeemLinkSchema = z
  .object({
    purpose: LinkPurposeSchema,
    email: EmailSchema.optional().openapi({ description: 'Required for purpose setup only' }),
    password: PasswordSchema,
  })
  .refine((b) => (b.purpose === 'setup') === (b.email !== undefined), {
    path: ['email'],
    message: 'Required for setup only',
  })
  .openapi('RedeemLink');

export type RedeemLink = z.infer<typeof RedeemLinkSchema>;

export const ForgotSchema = z.object({ email: EmailSchema }).openapi('Forgot');
