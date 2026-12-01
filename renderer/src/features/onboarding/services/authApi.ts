import type { Clerk } from '@clerk/clerk-js';

const API_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export type BackendMe = {
  id: string | null;
  clerkUserId: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  roles: string[];
  isOnboarded: boolean;
  organization?: { id: string; name?: string; slug?: string };
};

export type OrganizationOnboardingResult = {
  organizationId: string;
  organizationName: string;
  membershipId: string;
  role: string;
};

async function waitForClerkToken(clerk: Clerk, maxAttempts = 10, delayMs = 150): Promise<string> {
  for (let i = 0; i < maxAttempts; i++) {
    const token = await clerk.session?.getToken({ skipCache: i === 0 });
    if (token) return token;
    await new Promise<void>(r => setTimeout(r, delayMs));
  }
  throw new Error('Your Clerk session is not active. Please sign in again.');
}

async function authenticatedRequest<T>(clerk: Clerk, path: string, init: RequestInit = {}, preToken?: string): Promise<T> {
  const token = preToken ?? await waitForClerkToken(clerk);
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...init.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => undefined) as { message?: string } | undefined;
    throw new Error(body?.message || `Server request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function synchronizeUser(clerk: Clerk): Promise<BackendMe> {
  await authenticatedRequest(clerk, '/api/v1/auth/sync', { method: 'POST' });
  return authenticatedRequest<BackendMe>(clerk, '/api/v1/auth/me');
}

interface OnboardOrganizationInput {
  name: string;
  slug: string;
  clerkOrgId: string;
  country?: string;
  industry?: string;
  businessType?: string;
  teamSize?: string;
  modules?: string[];
  salesMethod?: string;
  taxId?: string;
  baseCurrencyCode?: string;
  timeZone?: string;
  fiscalYearStartMonth?: number;
}

export function onboardOrganization(
  clerk: Clerk,
  input: OnboardOrganizationInput,
  preToken?: string,
): Promise<OrganizationOnboardingResult> {
  const body: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === '' || value === undefined) continue;
    if (Array.isArray(value) && value.length === 0) continue;
    body[key] = value;
  }
  return authenticatedRequest(clerk, '/api/v1/auth/organizations', {
    method: 'POST',
    body: JSON.stringify(body),
  }, preToken);
}
