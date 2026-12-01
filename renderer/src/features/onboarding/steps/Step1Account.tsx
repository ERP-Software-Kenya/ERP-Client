import React, { useState } from 'react';
import { useOnboarding } from '../context/OnboardingContext';
import StepLayout from '../components/StepLayout';
import FieldInput from '../components/FieldInput';

export default function Step1Account() {
  const { data, setData, goNext, clerk, isClerkLoaded, refreshAuth, authError } = useOnboarding();
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [authMethod, setAuthMethod] = useState<'password' | 'otp'>('password');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pendingVerification, setPendingVerification] = useState(false);
  const [verificationKind, setVerificationKind] = useState<'signup' | 'signin'>('signup');
  const [verificationStrategy, setVerificationStrategy] = useState<'first_factor' | 'second_factor'>('second_factor');
  const [otpCode, setOtpCode] = useState('');

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!data.email.trim() || !data.email.includes('@')) nextErrors.email = 'Valid email is required';
    if (authMethod === 'password' && password.length < 8) nextErrors.password = 'Password must be at least 8 characters';
    return nextErrors;
  };

  const handleAuthSuccess = async (sessionId: string | null) => {
    if (!clerk) throw new Error('Secure account setup is unavailable. Please reload and try again.');
    if (sessionId) await clerk.setActive({ session: sessionId });
    await refreshAuth(clerk);
    goNext();
  };

  const handleCreateAccount = async () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length) { setErrors(validationErrors); return; }
    setLoading(true);
    setErrors({});
    try {
      if (!clerk?.client) throw new Error('Clerk is not available. Please reload and try again.');
      // Only sign out for sign-in flows — signing out before sign-up clears the
      // __client_uat cookie which makes prepare_verification return 401 "signed_out".
      if (mode === 'signin' && clerk.session) await clerk.signOut();

      if (mode === 'signin') {
        if (authMethod === 'otp') {
          await clerk.client.signIn.create({ strategy: 'email_code', identifier: data.email.trim() });
          setVerificationKind('signin');
          setVerificationStrategy('first_factor');
          setPendingVerification(true);
          return;
        }
        const signIn = await clerk.client.signIn.create({ identifier: data.email.trim(), password });
        if (signIn.status === 'complete') { await handleAuthSuccess(signIn.createdSessionId); return; }
        if (signIn.status === 'needs_second_factor' || signIn.status === 'needs_client_trust') {
          const emailFactor = signIn.supportedSecondFactors?.find((f) => f.strategy === 'email_code') as { strategy: 'email_code'; emailAddressId: string } | undefined;
          if (!emailFactor?.emailAddressId) throw new Error('No supported email verification method is available.');
          await signIn.prepareSecondFactor({ strategy: 'email_code', emailAddressId: emailFactor.emailAddressId });
          setVerificationKind('signin');
          setVerificationStrategy('second_factor');
          setPendingVerification(true);
          return;
        }
        throw new Error(`Additional authentication is required (${signIn.status}).`);
      }

      if (authMethod === 'otp') {
        const signUpResult = await clerk.client.signUp.create({ emailAddress: data.email.trim() });
        if (signUpResult.status === 'complete') { await handleAuthSuccess(signUpResult.createdSessionId); }
        else if (signUpResult.unverifiedFields.includes('email_address')) {
          await signUpResult.prepareEmailAddressVerification({ strategy: 'email_code' });
          setVerificationKind('signup');
          setPendingVerification(true);
        } else { setErrors({ submit: `Account creation incomplete. Status: ${signUpResult.status}` }); }
        return;
      }

      const signUpResult = await clerk.client.signUp.create({ emailAddress: data.email.trim(), password });
      if (signUpResult.status === 'complete') { await handleAuthSuccess(signUpResult.createdSessionId); }
      else if (signUpResult.unverifiedFields.includes('email_address')) {
        await signUpResult.prepareEmailAddressVerification({ strategy: 'email_code' });
        setVerificationKind('signup');
        setPendingVerification(true);
      } else { setErrors({ submit: `Account creation incomplete. Status: ${signUpResult.status}` }); }
    } catch (err: unknown) {
      const e = err as { errors?: { message?: string; code?: string; long_message?: string }[]; message?: string; status?: number };
      console.error('[Onboarding] sign-up error:', JSON.stringify(err, null, 2));
      const clerkMsg = e?.errors?.[0]?.long_message || e?.errors?.[0]?.message;
      setErrors({ submit: clerkMsg || e?.message || 'Account creation failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!otpCode.trim()) { setErrors({ submit: 'Please enter the verification code' }); return; }
    setLoading(true);
    setErrors({});
    try {
      if (!clerk?.client) throw new Error('Clerk is not available. Please reload and try again.');
      let verification: { status: string | null; createdSessionId: string | null };
      if (verificationKind === 'signin') {
        if (verificationStrategy === 'first_factor') {
          verification = await clerk.client.signIn.attemptFirstFactor({ strategy: 'email_code', code: otpCode.trim() });
        } else {
          verification = await clerk.client.signIn.attemptSecondFactor({ strategy: 'email_code', code: otpCode.trim() });
        }
      } else {
        verification = await clerk.client.signUp.attemptEmailAddressVerification({ code: otpCode.trim() });
      }
      if (verification.status === 'complete') {
        await handleAuthSuccess(verification.createdSessionId);
      } else if (verification.status === 'missing_requirements' && verificationKind === 'signup') {
        const pendingSignUp = clerk.client.signUp as unknown as { missingFields?: string[]; update: (u: Record<string, string>) => Promise<{ status: string; createdSessionId: string | null }> };
        const missing: string[] = pendingSignUp.missingFields ?? [];
        const knownFields = ['username', 'password', 'first_name', 'last_name'];
        const unsupported = missing.filter(f => !knownFields.includes(f));
        if (unsupported.length > 0) {
          setErrors({ submit: `Account setup requires additional information: ${unsupported.join(', ')}.` });
          return;
        }
        // Auto-fill everything Clerk requires that OTP sign-up doesn't collect.
        // If Clerk requires password, we generate one silently — user signed up via
        // OTP so they don't need a password; they can reset it via Clerk if needed.
        const prefix = (data.email.split('@')[0].replace(/[^a-z0-9]/gi, '') || 'user').slice(0, 15);
        const updates: Record<string, string> = {};
        if (missing.includes('username')) {
          updates.username = `${prefix}${Math.floor(1000 + Math.random() * 9000)}`;
        }
        if (missing.includes('first_name')) updates.firstName = data.firstName || prefix;
        if (missing.includes('last_name')) updates.lastName = data.lastName || 'User';
        if (missing.includes('password')) {
          const bytes = new Uint8Array(12);
          crypto.getRandomValues(bytes);
          updates.password = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('') + 'Aa1!';
        }
        const completed = await pendingSignUp.update(updates);
        if (completed.status === 'complete') { await handleAuthSuccess(completed.createdSessionId); return; }
        setErrors({ submit: `Account setup could not be completed. Status: ${completed.status}` });
      } else {
        setErrors({ submit: `Verification failed. Status: ${verification.status}` });
      }
    } catch (err: unknown) {
      const e = err as { errors?: { message?: string }[]; message?: string };
      setErrors({ submit: e?.errors?.[0]?.message || e?.message || 'Verification failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    if (pendingVerification) { void handleVerify(); return; }
    void handleCreateAccount();
  };

  const handleChange = (field: string, value: string) => {
    setData({ [field]: value });
    setErrors((prev) => ({ ...prev, [field]: '', submit: '' }));
  };

  if (!isClerkLoaded) {
    return (
      <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
        Loading secure account setup...
      </div>
    );
  }

  return (
    <StepLayout
      title={pendingVerification ? 'Verify your email' : mode === 'signin' ? 'Sign in to your account' : 'Create your account'}
      subtitle={pendingVerification ? 'Enter the code sent to your email address.' : mode === 'signin' ? 'Continue setting up your existing account.' : 'Start with the admin account that will own this ERP workspace.'}
      onContinue={handleContinue}
      continueLabel={pendingVerification ? 'Verify code' : mode === 'signin' ? 'Sign in' : 'Create account'}
      isLoading={loading}
      onBack={pendingVerification ? () => { setPendingVerification(false); setOtpCode(''); setErrors({}); } : undefined}
    >
      {!pendingVerification ? (
        <>
          <div className="flex gap-1 p-1 bg-muted rounded-lg mb-2">
              <button
                type="button"
                onClick={() => { setAuthMethod('password'); setErrors({}); }}
                className={`flex-1 h-7 rounded-md text-xs font-medium transition-colors ${authMethod === 'password' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Password
              </button>
              <button
                type="button"
                onClick={() => { setAuthMethod('otp'); setErrors({}); }}
                className={`flex-1 h-7 rounded-md text-xs font-medium transition-colors ${authMethod === 'otp' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >
                OTP / Magic link
              </button>
          </div>

          <FieldInput
            label="Email address"
            type="email"
            placeholder="admin@company.com"
            value={data.email}
            onChange={(e) => handleChange('email', e.target.value)}
            error={errors.email}
          />

          {authMethod === 'password' && (
            <FieldInput
              label="Password"
              type="password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setErrors((prev) => ({ ...prev, password: '', submit: '' })); }}
              error={errors.password}
              onKeyDown={(e) => e.key === 'Enter' && handleContinue()}
            />
          )}

          <button
            type="button"
            className="text-xs text-primary hover:underline"
            onClick={() => { setMode((m) => { const next = m === 'signup' ? 'signin' : 'signup'; if (next === 'signup') setAuthMethod('password'); return next; }); setErrors({}); }}
          >
            {mode === 'signup' ? 'Already have an account? Sign in' : 'Need an account? Create one'}
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Enter the verification code sent to <strong className="text-foreground">{data.email}</strong>.
          </p>
          <FieldInput
            label="Verification code"
            type="text"
            placeholder="123456"
            value={otpCode}
            onChange={(e) => { setOtpCode(e.target.value); setErrors({}); }}
            error={errors.submit}
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && handleContinue()}
          />
        </>
      )}

      {!pendingVerification && <div id="clerk-captcha" />}

      {errors.submit && !pendingVerification && (
        <p className="text-xs text-destructive bg-destructive/10 rounded-md px-3 py-2">{errors.submit}</p>
      )}
      {authError && !errors.submit && (
        <p className="text-xs text-destructive bg-destructive/10 rounded-md px-3 py-2">{authError}</p>
      )}
    </StepLayout>
  );
}
