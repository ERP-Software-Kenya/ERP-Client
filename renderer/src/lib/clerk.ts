import { Clerk } from '@clerk/clerk-js';

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
if (!publishableKey) {
  throw new Error('VITE_CLERK_PUBLISHABLE_KEY is not set — add it to renderer/.env');
}

// In dev mode (browser or Electron loading localhost:5173) route every Clerk
// FAPI call through the Vite proxy at /api/__clerk so requests are same-origin.
// Same-origin requests carry cookies freely — no SameSite=Lax restriction.
// In production Electron the main-process webRequest interceptors handle this.
const proxyUrl = import.meta.env.DEV && typeof window !== 'undefined'
  ? `${window.location.origin}/api/__clerk`
  : undefined;

export const clerk = new Clerk(publishableKey, proxyUrl ? { proxyUrl } : {});
