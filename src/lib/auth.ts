import { supabase } from './supabase';
import { getCookie, setCookie, removeCookie } from './cookies';

const COOKIE_NAME = 'kinetic_auth';

export interface AuthUser {
  email: string;
  role: string;
  name: string;
  id: string;
}

export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export function getAuthUser(): AuthUser | null {
  try {
    const raw = getCookie(COOKIE_NAME);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveAuth(user: AuthUser) {
  setCookie(COOKIE_NAME, JSON.stringify(user));
}

export function clearAuth() {
  removeCookie(COOKIE_NAME);
}

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '').trim();
}

export async function signIn(email: string, password: string) {
  const input = email.toLowerCase().trim();

  if (!password || password.length < 1) {
    return { error: new Error('Password is required.') };
  }

  try {
    const passwordHash = await hashPassword(password);

    let { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, contact_email, system_role, password_hash')
      .eq('contact_email', input)
      .maybeSingle();

    if (!data || error) {
      const normalizedInput = normalizeName(input);
      const { data: allProfiles } = await supabase
        .from('profiles')
        .select('id, full_name, contact_email, system_role, password_hash');

      if (allProfiles) {
        data = allProfiles.find((p: any) =>
          p.contact_email?.toLowerCase() === input ||
          normalizeName(p.full_name) === normalizedInput ||
          p.full_name?.toLowerCase() === input
        ) ?? null;
      }
    }

    if (!data) {
      return { error: new Error('Invalid email or password.') };
    }

    if (data.password_hash !== passwordHash) {
      return { error: new Error('Invalid email or password.') };
    }

    const role = data.system_role?.toLowerCase() || 'officer';

    const emailToStore = data.contact_email || input;

    saveAuth({
      email: emailToStore,
      role: role === 'admin' ? 'admin' : 'officer',
      name: data.full_name || '',
      id: data.id,
    });

    // Ensure contact_email is set on the profile so email-based lookups work
    if (!data.contact_email && input && input.includes('@')) {
      await supabase.from('profiles').update({ contact_email: input }).eq('id', data.id);
    }

    return { data: { user: { email: input, role } } };
  } catch (e: any) {
    return { error: new Error(e.message || 'Authentication failed.') };
  }
}

export function signOut() {
  clearAuth();
  return { error: null };
}

export async function changePassword(oldPassword: string, newPassword: string) {
  const user = getAuthUser();
  if (!user) {
    return { error: new Error('Not authenticated.') };
  }

  if (!newPassword || newPassword.length < 4) {
    return { error: new Error('New password must be at least 4 characters.') };
  }

  try {
    const oldHash = await hashPassword(oldPassword);
    const newHash = await hashPassword(newPassword);

    const { data, error } = await supabase
      .from('profiles')
      .select('password_hash')
      .eq('contact_email', user.email)
      .maybeSingle();

    if (error || !data) {
      return { error: new Error('User not found.') };
    }

    if (data.password_hash !== oldHash) {
      return { error: new Error('Current password is incorrect.') };
    }

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ password_hash: newHash })
      .eq('contact_email', user.email);

    if (updateError) {
      return { error: new Error('Failed to update password.') };
    }

    return { error: null };
  } catch (e: any) {
    return { error: new Error(e.message || 'Password change failed.') };
  }
}
