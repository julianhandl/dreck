import { ROLES } from '@dreck/shared/access';
import { LANGUAGES } from '@dreck/shared/i18n';
import { z } from '@hono/zod-openapi';
import { EmailSchema, PasswordSchema } from './auth';
import { nonEmpty } from './common';

export const MeSchema = z
  .object({
    id: z.number().int(),
    name: z.string(),
    email: z.string(),
    role: z.enum(ROLES),
    language: z.enum(LANGUAGES).nullable(),
    teamUi: z.boolean(),
  })
  .openapi('Me');

export type Me = z.infer<typeof MeSchema>;

export const UpdateMeSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(200).optional(),
    email: EmailSchema.optional(),
    language: z.enum(LANGUAGES).nullable().optional(),
    currentPassword: z
      .string()
      .optional()
      .openapi({ description: 'Required when the email changes' }),
  })
  .refine(nonEmpty, 'Nothing to change')
  .openapi('UpdateMe');

export type UpdateMe = z.infer<typeof UpdateMeSchema>;

export const ChangePasswordSchema = z
  .object({ currentPassword: z.string(), newPassword: PasswordSchema })
  .openapi('ChangePassword');

export const ApiTokenSchema = z
  .object({
    id: z.number().int(),
    name: z.string(),
    createdAt: z.iso.datetime({ offset: true }),
    lastUsedAt: z.iso.datetime({ offset: true }).nullable(),
  })
  .openapi('ApiToken');

export type ApiToken = z.infer<typeof ApiTokenSchema>;

export const CreateApiTokenSchema = z
  .object({ name: z.string().trim().min(1).max(100) })
  .openapi('CreateApiToken');

export const CreatedApiTokenSchema = z
  .object({
    token: ApiTokenSchema,
    secret: z.string().openapi({ description: 'Shown once', example: 'dreck_…' }),
  })
  .openapi('CreatedApiToken');
