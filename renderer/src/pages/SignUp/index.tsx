import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { clerk } from '../../lib/clerk';
import { activateSession, clerkErrorMessage, signUpWithEmailOtp, signUpWithPassword, startGoogleOAuth, verifyEmailCode } from '../../lib/auth-flow';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import AuthBootScreen from '../../components/auth/AuthBootScreen';
import LoginVisualPanel from '../../components/auth/LoginVisualPanel';
import { getAppName } from '../../lib/branding';
import { toast } from 'sonner';

export default function SignUp() {
  const { user, syncing, bootPhase, refresh } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [authMethod, setAuthMethod] = useState<'password' | 'otp'>('password');
  const [otpStage, setOtpStage] = useState<'send' | 'verify'>('send');
  const [otpCode, setOtpCode] = useState('');

  if (syncing && clerk.session) {
    return <AuthBootScreen phase={bootPhase ?? 'session'} />;
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  const requireClerkClient = () => {
    if (!clerk.client) {
      toast.error('Clerk is still starting up — try again in a moment');
      return false;
    }
    return true;
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireClerkClient()) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      await signUpWithPassword(clerk.client!.signUp, {
        emailAddress: email.trim(),
        password,
      });
      toast.success('Enter the verification code we emailed you');
      navigate('/verify-email');
    } catch (error: any) {
      const msg = clerkErrorMessage(error, 'Sign up failed');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUpOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireClerkClient()) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      await signUpWithEmailOtp(clerk.client!.signUp, {
        emailAddress: email.trim(),
      });
      toast.success('Enter the verification code we emailed you');
      setOtpStage('verify');
    } catch (error: any) {
      const msg = clerkErrorMessage(error, 'Sign up failed');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireClerkClient()) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      let result = await verifyEmailCode(clerk.client!.signUp, otpCode);
      if (result.status === 'missing_requirements') {
        const signUp = clerk.client!.signUp as unknown as { missingFields?: string[]; update: (u: Record<string, string>) => Promise<typeof result> };
        const missing: string[] = signUp.missingFields ?? [];
        const prefix = (email.split('@')[0].replace(/[^a-z0-9]/gi, '') || 'user').slice(0, 15);
        const updates: Record<string, string> = {};
        if (missing.includes('username')) updates.username = `${prefix}${Math.floor(1000 + Math.random() * 9000)}`;
        if (missing.includes('first_name')) updates.firstName = prefix;
        if (missing.includes('last_name')) updates.lastName = 'User';
        if (missing.includes('password')) {
          const bytes = new Uint8Array(12);
          crypto.getRandomValues(bytes);
          updates.password = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('') + 'Aa1!';
        }
        if (Object.keys(updates).length > 0) result = await signUp.update(updates);
      }
      if (result.status === 'complete') {
        await activateSession(result.createdSessionId, refresh);
        navigate('/', { replace: true });
      } else {
        throw new Error(`Unexpected sign-up status: ${result.status}`);
      }
    } catch (error: any) {
      const msg = clerkErrorMessage(error, 'Verification failed');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpTabSwitch = (method: 'password' | 'otp') => {
    setAuthMethod(method);
    setErrorMsg(null);
    setOtpStage('send');
    setOtpCode('');
  };

  const handleGoogle = async () => {
    if (!requireClerkClient()) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      await startGoogleOAuth(clerk.client!.signIn);
    } catch (error: any) {
      const msg = clerkErrorMessage(error, 'Google sign-in failed');
      setErrorMsg(msg);
      toast.error(msg);
      setLoading(false);
    }
  };

  const checkCapsLock = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockActive(e.getModifierState('CapsLock'));
    }
  };

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      <LoginVisualPanel />

      <div className="flex-1 flex items-center justify-center px-6 py-10 overflow-y-auto">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <h1 className="text-2xl font-semibold tracking-tight mb-1 lg:hidden">{getAppName()}</h1>
            <p className="text-muted-foreground">Create your account</p>
          </div>

          <div className="flex rounded-lg border border-border mb-6 p-1 gap-1 bg-muted/30">
            <button
              type="button"
              onClick={() => handleOtpTabSwitch('password')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${authMethod === 'password' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}
            >
              Password
            </button>
            <button
              type="button"
              onClick={() => handleOtpTabSwitch('otp')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${authMethod === 'otp' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}
            >
              Email OTP
            </button>
          </div>

          {authMethod === 'password' ? (
            <form onSubmit={handleSignUp} className="space-y-6">
              {errorMsg && (
                <div className="p-3 text-sm rounded-md bg-destructive/10 border border-destructive/20 text-destructive">
                  {errorMsg}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="signUpEmail">Email</Label>
                <Input
                  id="signUpEmail"
                  type="email"
                  value={email}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setEmail(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  required
                  autoComplete="email"
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signUpPassword">Password</Label>
                <div className="relative">
                  <Input
                    id="signUpPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    onKeyDown={checkCapsLock}
                    onKeyUp={checkCapsLock}
                    required
                    autoComplete="new-password"
                    className="pr-10"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none focus:ring-1 focus:ring-ring rounded p-1 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    disabled={loading}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {capsLockActive && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                    Caps Lock is ON
                  </p>
                )}
              </div>

              <div id="clerk-captcha" />
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="animate-spin" />}
                {loading ? 'Creating account...' : 'Sign Up'}
              </Button>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">or</span>
                </div>
              </div>
              <Button type="button" variant="outline" className="w-full" disabled={loading} onClick={handleGoogle}>
                Continue with Google
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{' '}
                <Link to="/login" className="text-primary underline underline-offset-2">
                  Sign in
                </Link>
              </p>
            </form>
          ) : (
            <div className="space-y-6">
              {otpStage === 'send' ? (
                <form onSubmit={handleSignUpOtp} className="space-y-6">
                  {errorMsg && (
                    <div className="p-3 text-sm rounded-md bg-destructive/10 border border-destructive/20 text-destructive">
                      {errorMsg}
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="otp-signUpEmail">Email</Label>
                    <Input
                      id="otp-signUpEmail"
                      type="email"
                      value={email}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        setEmail(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      required
                      autoComplete="email"
                      disabled={loading}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading && <Loader2 className="animate-spin" />}
                    {loading ? 'Sending...' : 'Send code'}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtpSignUp} className="space-y-6">
                  {errorMsg && (
                    <div className="p-3 text-sm rounded-md bg-destructive/10 border border-destructive/20 text-destructive">
                      {errorMsg}
                    </div>
                  )}
                  <p className="text-sm text-muted-foreground">
                    Code sent to <span className="font-medium text-foreground">{email}</span>
                  </p>
                  <div className="space-y-2">
                    <Label htmlFor="otp-signUpCode">Verification code</Label>
                    <Input
                      id="otp-signUpCode"
                      type="text"
                      inputMode="numeric"
                      value={otpCode}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        setOtpCode(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      required
                      autoFocus
                      autoComplete="one-time-code"
                      disabled={loading}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading && <Loader2 className="animate-spin" />}
                    {loading ? 'Verifying...' : 'Verify'}
                  </Button>
                  <p className="text-center text-sm text-muted-foreground">
                    <button
                      type="button"
                      onClick={() => { setOtpStage('send'); setOtpCode(''); setErrorMsg(null); }}
                      className="text-primary underline underline-offset-2"
                      disabled={loading}
                    >
                      Back
                    </button>
                  </p>
                </form>
              )}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">or</span>
                </div>
              </div>
              <Button type="button" variant="outline" className="w-full" disabled={loading} onClick={handleGoogle}>
                Continue with Google
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{' '}
                <Link to="/login" className="text-primary underline underline-offset-2">
                  Sign in
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
