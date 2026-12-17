/**
 * Demo auth types — frontend-only simulated accounts (localStorage).
 * Not a real security model; used so checkout can practise sign-in / sign-up.
 */

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

/** What we persist for registered demo users (password is hashed). */
export interface AuthAccountRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
}

export type AuthAccounts = Record<string, AuthAccountRecord>;
