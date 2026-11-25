import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

const COOKIE = 'dreck_session';
const MAX_AGE_SECONDS = 90 * 24 * 60 * 60;

function cookieOptions(c: Context): {
  path: string;
  httpOnly: true;
  sameSite: 'Strict';
  secure: boolean;
} {
  const host = new URL(c.req.url).hostname;
  return {
    path: '/',
    httpOnly: true,
    sameSite: 'Strict',
    secure: host !== 'localhost' && host !== '127.0.0.1',
  };
}

/** Sets the session cookie (value from `createSession`), valid for 90 days. Unsigned: the DB checks it. */
export function setSessionCookie(c: Context, value: string): void {
  setCookie(c, COOKIE, value, { ...cookieOptions(c), maxAge: MAX_AGE_SECONDS });
}

export function readSessionCookie(c: Context): string | undefined {
  return getCookie(c, COOKIE);
}

export function clearSessionCookie(c: Context): void {
  deleteCookie(c, COOKIE, cookieOptions(c));
}
