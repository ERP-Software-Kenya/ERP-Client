import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { clerk } from '../../lib/clerk';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function CreateOrganization() {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, refresh, needsOrgSetup, logout } = useAuth();
  const navigate = useNavigate();

  // Allow access when the Clerk session is pending org setup (new user, no backend user yet).
  if (!user && !needsOrgSetup) return <Navigate to="/login" replace />;
  if (user?.organization) return <Navigate to="/" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    let clerkOrg: Awaited<ReturnType<typeof clerk.createOrganization>> | undefined;
    let backendDone = false;
    try {
      // Capture the JWT NOW — before createOrganization() corrupts Clerk's token cache.
      // clerk.createOrganization() updates the SDK's internal session state (new membership),
      // which clears lastActiveToken. Any token fetch after that returns null until a full
      // touch+tokens round-trip completes — which is unreliable here. Grabbing it first
      // guarantees we have a valid JWT for the backend call regardless of what Clerk does
      // internally. Works for both pending sessions (OTP flow) and active sessions (password).
      const token = await clerk.session?.getToken() ?? null;
      if (!token) {
        throw new Error('Your session expired — please sign in again');
      }

      clerkOrg = await clerk.createOrganization({ name: name.trim() });

      // Use the pre-fetched token directly (bypasses the token provider, which would
      // return null after createOrganization() cleared lastActiveToken).
      const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
      const resp = await fetch(`${apiBase}/api/v1/auth/organizations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ name: name.trim(), slug: slug.trim(), clerkOrgId: clerkOrg.id }),
      });
      if (!resp.ok) {
        const errorBody = await resp.json().catch(() => ({})) as Record<string, unknown>;
        throw new Error((errorBody.message as string | undefined) || `HTTP ${resp.status}`);
      }
      backendDone = true;

      // DB record exists — now activate the org in Clerk so the JWT reflects the new org.
      await clerk.setActive({ organization: clerkOrg.id });
      await refresh();
      toast.success('Organization created');
      navigate('/');
    } catch (error: any) {
      // Only destroy the Clerk org if the backend hasn't persisted the DB record yet.
      // Once backendDone is true both systems have the org — don't wipe Clerk side.
      if (clerkOrg && !backendDone) await clerkOrg.destroy().catch(() => {});
      toast.error(error.message || 'Failed to create organization');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
      <div className="w-full max-w-md p-8 bg-card border border-border rounded-xl shadow-lg">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-primary mb-2">Create Your Organization</h1>
          <p className="text-muted-foreground">One more step before you get started</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Organization Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                const nextName = e.target.value;
                setName(nextName);
                setSlug((current) => (current === slugify(name) || !current ? slugify(nextName) : current));
              }}
              required
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="slug">Slug</Label>
            <Input
              id="slug"
              value={slug}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSlug(slugify(e.target.value))}
              placeholder="acme-inc"
              required
            />
            <p className="text-xs text-muted-foreground">Used in links and invites. Lowercase letters, numbers, and dashes only.</p>
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Creating...' : 'Create Organization'}
          </Button>
        </form>
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => logout()}
            className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-2"
          >
            Sign out and use a different account
          </button>
        </div>
      </div>
    </div>
  );
}
