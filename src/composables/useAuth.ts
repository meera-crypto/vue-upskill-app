/**
 * useAuth — demo authentication shared across the app.
 *
 * Vue idea: module-scope refs act like a tiny global store (same pattern as
 * useCart / useToast). Sign-in on checkout updates AccountPage without Pinia.
 *
 * Accounts live in localStorage. Passwords are SHA-256 hashed in the browser
 * for practise only — this is NOT real security (no server, no salt rotation).
 */
import { ref, computed } from "vue";
import type { AuthAccountRecord, AuthAccounts, AuthUser } from "@/types/auth";
import { validateEmail, validatePassword } from "@/utils/checkoutValidation";

const ACCOUNTS_KEY = "mercantile-auth-accounts";
const SESSION_KEY = "mercantile-auth-session";

function loadAccounts(): AuthAccounts {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return parsed as AuthAccounts;
  } catch {
    return {};
  }
}

function persistAccounts(next: AuthAccounts) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    /* quota / private mode */
  }
}

function loadSession(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const user = parsed as AuthUser;
    if (!user.id || !user.email) return null;
    return user;
  } catch {
    return null;
  }
}

function persistSession(user: AuthUser | null) {
  if (typeof window === "undefined") return;
  try {
    if (!user) {
      window.localStorage.removeItem(SESSION_KEY);
      return;
    }
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } catch {
    /* ignore */
  }
}

async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function toUser(record: AuthAccountRecord): AuthUser {
  return {
    id: record.id,
    email: record.email,
    name: record.name,
    createdAt: record.createdAt,
  };
}

const accounts = ref<AuthAccounts>(loadAccounts());
const user = ref<AuthUser | null>(loadSession());

const isSignedIn = computed(() => user.value != null);

export type AuthResult =
  | { ok: true; user: AuthUser }
  | { ok: false; error: string };

async function signUp(
  emailInput: string,
  password: string,
  nameInput = "",
): Promise<AuthResult> {
  const emailError = validateEmail(emailInput);
  if (emailError) return { ok: false, error: emailError };
  const passwordError = validatePassword(password);
  if (passwordError) return { ok: false, error: passwordError };

  const email = emailInput.trim().toLowerCase();
  if (accounts.value[email]) {
    return { ok: false, error: "An account with this email already exists." };
  }

  const passwordHash = await hashPassword(password);
  const record: AuthAccountRecord = {
    id: `user_${Date.now().toString(36)}`,
    email,
    name: nameInput.trim() || email.split("@")[0] || "Shopper",
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  accounts.value = { ...accounts.value, [email]: record };
  persistAccounts(accounts.value);

  const next = toUser(record);
  user.value = next;
  persistSession(next);
  return { ok: true, user: next };
}

async function signIn(
  emailInput: string,
  password: string,
): Promise<AuthResult> {
  const emailError = validateEmail(emailInput);
  if (emailError) return { ok: false, error: emailError };
  if (!password) return { ok: false, error: "Password is required." };

  const email = emailInput.trim().toLowerCase();
  const record = accounts.value[email];
  if (!record) {
    return { ok: false, error: "No account found for this email." };
  }

  const passwordHash = await hashPassword(password);
  if (passwordHash !== record.passwordHash) {
    return { ok: false, error: "Incorrect password." };
  }

  const next = toUser(record);
  user.value = next;
  persistSession(next);
  return { ok: true, user: next };
}

function signOut() {
  user.value = null;
  persistSession(null);
}

export function useAuth() {
  return {
    user,
    isSignedIn,
    signUp,
    signIn,
    signOut,
  };
}
