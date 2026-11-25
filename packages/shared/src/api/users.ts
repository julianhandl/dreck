import { ROLES } from '@dreck/shared/access';
import { z } from '@hono/zod-openapi';
import { EmailSchema, LINK_PURPOSES } from './auth';
import { NameSchema, nonEmpty } from './common';

export const USER_STATUSES = ['active', 'invited', 'deactivated'] as const;

export const UserStatusSchema = z.enum(USER_STATUSES).openapi('UserStatus');

export type UserStatus = z.infer<typeof UserStatusSchema>;

const RoleSchema = z.enum(ROLES);

const ProjectIdsSchema = z.array(z.number().int().positive());

export const UserSchema = z
  .object({
    id: z.number().int(),
    name: z.string(),
    email: z.string().nullable().openapi({ description: 'null only for the placeholder Admin' }),
    role: RoleSchema,
    status: UserStatusSchema,
    allProjects: z.boolean().openapi({ description: 'Always true for Admin and Manager' }),
    projectIds: ProjectIdsSchema.openapi({
      description: 'Assigned Projects; empty for Admin, Manager and with allProjects',
    }),
  })
  .openapi('User');

export type User = z.infer<typeof UserSchema>;

export const CreateUserSchema = z
  .object({
    email: EmailSchema,
    name: NameSchema,
    role: RoleSchema,
    allProjects: z.boolean().optional().openapi({ description: 'Default true' }),
    projectIds: ProjectIdsSchema.optional(),
  })
  .openapi('CreateUser');

export type CreateUser = z.infer<typeof CreateUserSchema>;

export const UpdateUserSchema = z
  .strictObject({
    name: NameSchema.optional(),
    email: EmailSchema.optional(),
    role: RoleSchema.optional(),
    allProjects: z.boolean().optional(),
    projectIds: ProjectIdsSchema.optional(),
  })
  .refine(nonEmpty, 'Nothing to change')
  .openapi('UpdateUser');

export type UpdateUser = z.infer<typeof UpdateUserSchema>;

export const UserLinkSchema = z
  .object({
    purpose: z.enum(LINK_PURPOSES).extract(['invite', 'reset']),
    token: z.string(),
    expiresAt: z.string().openapi({ description: 'ISO 8601 instant' }),
  })
  .openapi('UserLink');

export type UserLink = z.infer<typeof UserLinkSchema>;
