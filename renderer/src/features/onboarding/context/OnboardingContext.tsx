import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { Clerk } from '@clerk/clerk-js';
import { clerk as appClerk } from '../../../lib/clerk';
import type { OnboardingData } from '../types';
import { BackendMe, synchronizeUser } from '../services/authApi';

const defaultData: OnboardingData = {
  firstName: '',
  lastName: '',
  email: '',
  orgName: '',
  industry: '',
  country: '',
  taxId: '',
  baseCurrencyCode: 'USD',
  timeZone: 'UTC',
  fiscalYearStartMonth: 1,
  businessType: '',
  teamSize: '',
  modules: [],
  salesMethod: '',
  plan: '',
  billing: 'monthly',
  clerkOrgId: undefined,
};

const STORAGE_KEY = 'erp_onboarding_data';

function readSafeOnboardingData(): OnboardingData {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as Partial<OnboardingData> & { password?: string };
    const { password: _pw, ...safe } = parsed;
    void _pw;
    return { ...defaultData, ...safe };
  } catch {
    return defaultData;
  }
}

interface OnboardingContextType {
  data: OnboardingData;
  setData: (updates: Partial<OnboardingData>) => void;
  clerk: Clerk | null;
  setClerk: (c: Clerk | null) => void;
  isClerkLoaded: boolean;
  isSignedIn: boolean;
  authState: 'loading' | 'signed_out' | 'needs_organization' | 'complete' | 'error';
  authError: string | null;
  backendUser: BackendMe | null;
  refreshAuth: (instance?: Clerk) => Promise<BackendMe | null>;
  step: number;
  totalSteps: number;
  goNext: () => void;
  goBack: () => void;
  goTo: (step: number) => void;
  onClose: () => void;
}

const OnboardingContext = createContext<OnboardingContextType | null>(null);

export function OnboardingProvider({
  children,
  onClose,
  initialStep = 1,
}: {
  children: ReactNode;
  onClose: () => void;
  initialStep?: number;
}) {
  const [step, setStep] = useState(initialStep);
  const [data, setDataState] = useState<OnboardingData>(readSafeOnboardingData);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const [clerk, setClerk] = useState<Clerk | null>(null);
  const [isClerkLoaded, setIsClerkLoaded] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [authState, setAuthState] = useState<OnboardingContextType['authState']>('loading');
  const [authError, setAuthError] = useState<string | null>(null);
  const [backendUser, setBackendUser] = useState<BackendMe | null>(null);
  const totalSteps = 8;

  const waitForToken = async (clerkInstance: Clerk, maxAttempts = 10, delayMs = 150): Promise<void> => {
    for (let i = 0; i < maxAttempts; i++) {
      const token = await clerkInstance.session?.getToken();
      if (token) return;
      await new Promise<void>(r => setTimeout(r, delayMs));
    }
  };

  const refreshAuth = async (instance?: Clerk): Promise<BackendMe | null> => {
    const activeClerk = instance ?? clerk;
    if (!activeClerk) {
      setAuthError('Clerk is not configured. Account setup is unavailable.');
      setAuthState('error');
      return null;
    }
    if (!activeClerk.session) {
      setIsSignedIn(false);
      setBackendUser(null);
      setAuthState('signed_out');
      return null;
    }
    setAuthState('loading');
    setAuthError(null);
    try {
      // New sessions (OTP sign-up) need a moment before getToken() returns a JWT.
      await waitForToken(activeClerk);
      const me = await synchronizeUser(activeClerk);
      setIsSignedIn(true);
      setBackendUser(me);
      setAuthState(me.isOnboarded ? 'complete' : 'needs_organization');
      return me;
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Unable to synchronize your account');
      setAuthState('error');
      throw error;
    }
  };

  useEffect(() => {
    let mounted = true;
    const initClerk = async () => {
      try {
        // Reuse the main app's Clerk singleton — creating a second instance with
        // the same publishable key causes localStorage client-token conflicts → 401s.
        if (!appClerk.loaded) {
          await appClerk.load();
        }
        if (!mounted) return;
        setClerk(appClerk as unknown as Clerk);
        setIsClerkLoaded(true);
        await refreshAuth(appClerk as unknown as Clerk);
      } catch (e) {
        if (mounted) {
          setAuthError(e instanceof Error ? e.message : 'Clerk failed to load');
          setAuthState('error');
          setIsClerkLoaded(true);
        }
      }
    };
    void initClerk();
    return () => { mounted = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setData = (updates: Partial<OnboardingData>) => {
    setDataState((prev) => ({ ...prev, ...updates }));
  };

  const goNext = () => setStep((s) => Math.min(s + 1, totalSteps));
  const goBack = () => setStep((s) => Math.max(s - 1, 1));
  const goTo = (s: number) => setStep(s);

  return (
    <OnboardingContext.Provider value={{
      data, setData, clerk, setClerk,
      isClerkLoaded, isSignedIn,
      authState, authError, backendUser, refreshAuth,
      step, totalSteps, goNext, goBack, goTo, onClose,
    }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error('useOnboarding must be used inside OnboardingProvider');
  return ctx;
}
