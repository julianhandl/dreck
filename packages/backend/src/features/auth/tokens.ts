import { createHash, randomBytes } from 'node:crypto';

/** 32 random bytes, base64url. */
export const randomToken = (): string => randomBytes(32).toString('base64url');

/** SHA-256 as hex; secrets are stored only in this form. */
export const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex');
