import React, { useState } from 'react';
import { useOnboarding } from '../context/OnboardingContext';
import ProgressBar from '../components/ProgressBar';
import { onboardOrganization } from '../services/authApi';
import { Check } from 'lucide-react';

interface Plan {
  id: 'starter' | 'growth' | 'enterprise';
  name: string;
  desc: string;
  monthlyPrice: number;
  annualPrice: number;
  featured: boolean;
  features: { text: string; included: boolean }[];
  btnLabel: string;
}

const PLANS: Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    desc: 'For solo operators & small teams',
    monthlyPrice: 0,
    annualPrice: 0,
    featured: false,
    btnLabel: 'Get started free',
    features: [
      { text: 'Up to 2 users', included: true },
      { text: 'Inventory management', included: true },
      { text: 'Basic invoicing (20/mo)', included: true },
      { text: 'Customer management', included: true },
      { text: 'Purchase orders', included: false },
      { text: 'Advanced reports', included: false },
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    desc: 'For growing businesses',
    monthlyPrice: 49,
    annualPrice: 39,
    featured: true,
    btnLabel: 'Start 14-day free trial',
    features: [
      { text: 'Up to 15 users', included: true },
      { text: 'Full inventory + transfers', included: true },
      { text: 'Unlimited invoicing', included: true },
      { text: 'CRM & customers', included: true },
      { text: 'Purchase orders', included: true },
      { text: 'Advanced reports', included: true },
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    desc: 'For large teams & enterprises',
    monthlyPrice: 149,
    annualPrice: 119,
    featured: false,
    btnLabel: 'Contact sales',
    features: [
      { text: 'Unlimited users', included: true },
      { text: 'Everything in Growth', included: true },
      { text: 'Multi-location', included: true },
      { text: 'Custom integrations & API', included: true },
      { text: 'Audit logs & compliance', included: true },
      { text: '24/7 priority support', included: true },
    ],
  },
];

export default function Step7Pricing() {
  const { data, setData, goNext, goBack, clerk, refreshAuth } = useOnboarding();
  const [billing, setBilling] = useState<'monthly' | 'annual'>(data.billing);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelect = async (planId: 'starter' | 'growth' | 'enterprise') => {
    setData({ plan: planId, billing });
    setLoading(true);
    setError(null);
    try {
      if (!clerk?.session || !data.orgName.trim()) {
        throw new Error('An authenticated account and organization name are required.');
      }

      // Capture token BEFORE createOrganization() — same fix as CreateOrganization/index.tsx.
      // createOrganization() clears Clerk's lastActiveToken; any getToken() after it is unreliable.
      const preToken = await clerk.session.getToken();
      if (!preToken) throw new Error('Session expired — please sign in again.');

      const memberships = await clerk.user?.getOrganizationMemberships();
      const reusableMembership = memberships?.data.find((m) =>
        m.organization.id === data.clerkOrgId ||
        m.organization.name.trim().toLowerCase() === data.orgName.trim().toLowerCase(),
      );
      const clerkOrg = reusableMembership?.organization ?? await clerk.createOrganization({ name: data.orgName.trim() });
      setData({ clerkOrgId: clerkOrg.id });
      // Note: setActive is intentionally called AFTER the backend — same pattern as CreateOrganization.

      const result = await onboardOrganization(clerk, {
        name: data.orgName.trim(),
        slug: clerkOrg.slug || data.orgName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
        clerkOrgId: clerkOrg.id,
        country: data.country || undefined,
        industry: data.industry || undefined,
        businessType: data.businessType || undefined,
        teamSize: data.teamSize || undefined,
        modules: data.modules.length ? data.modules : undefined,
        salesMethod: data.salesMethod || undefined,
        taxId: data.taxId || undefined,
        baseCurrencyCode: data.baseCurrencyCode || undefined,
        timeZone: data.timeZone || undefined,
        fiscalYearStartMonth: data.fiscalYearStartMonth || undefined,
      }, preToken);

      if (result.role !== 'org_admin') throw new Error('Workspace was created without the required organization administrator role.');
      await clerk.setActive({ organization: clerkOrg.id });
      const me = await refreshAuth(clerk);
      if (!me?.isOnboarded || !me.organization?.id) throw new Error('Workspace verification failed. Please retry.');
    } catch (err) {
      const e = err as { errors?: { longMessage?: string; message?: string }[]; message?: string };
      setError(e?.errors?.[0]?.longMessage || e?.errors?.[0]?.message || e?.message || 'Failed to create workspace. Please try again.');
      setLoading(false);
      return;
    }
    setLoading(false);
    goNext();
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Top bar */}
      <div className="flex items-center gap-4 mb-6">
        <button
          type="button"
          onClick={goBack}
          disabled={loading}
          className="text-sm text-muted-foreground hover:text-foreground disabled:opacity-50 transition-colors"
        >
          ← Back
        </button>
        <div className="flex-1 flex justify-center">
          <ProgressBar />
        </div>
      </div>

      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold text-foreground">Pick your plan.</h1>
        <p className="text-muted-foreground text-sm mt-1">Start free. Upgrade as you grow. Cancel anytime.</p>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Billing toggle */}
      <div className="flex justify-center mb-6">
        <div className="flex gap-1 p-1 bg-muted rounded-lg">
          <button
            type="button"
            onClick={() => setBilling('monthly')}
            className={`h-8 px-4 rounded-md text-sm font-medium transition-colors ${billing === 'monthly' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBilling('annual')}
            className={`h-8 px-4 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${billing === 'annual' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Annual
            <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-semibold">-20%</span>
          </button>
        </div>
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {PLANS.map((plan) => {
          const price = billing === 'monthly' ? plan.monthlyPrice : plan.annualPrice;
          return (
            <div
              key={plan.id}
              className={`relative flex flex-col rounded-xl border-2 p-5 ${plan.featured ? 'border-primary' : 'border-border'} bg-card`}
            >
              {plan.featured && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-semibold px-3 py-0.5 rounded-full">
                  Most popular
                </div>
              )}
              <div className="text-base font-bold text-foreground">{plan.name}</div>
              <div className="text-xs text-muted-foreground mt-0.5 mb-4">{plan.desc}</div>
              <div className="text-3xl font-bold text-foreground">
                {price === 0 ? '$0' : `$${price}`}
                {price > 0 && <span className="text-sm font-normal text-muted-foreground"> /mo</span>}
              </div>
              <div className="text-xs text-muted-foreground mt-1 mb-4">
                {price === 0 ? 'Free forever' : billing === 'annual' ? `Billed annually ($${price * 12}/yr)` : 'Billed monthly'}
              </div>
              <ul className="flex-1 space-y-1.5 mb-5">
                {plan.features.map((f) => (
                  <li key={f.text} className={`flex items-center gap-2 text-xs ${f.included ? 'text-foreground' : 'text-muted-foreground line-through'}`}>
                    <Check size={12} className={f.included ? 'text-primary shrink-0' : 'text-muted-foreground shrink-0'} strokeWidth={2.5} />
                    {f.text}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => void handleSelect(plan.id)}
                disabled={loading}
                className={`w-full h-9 rounded-lg text-sm font-semibold transition-opacity disabled:opacity-50 disabled:cursor-not-allowed ${
                  plan.featured
                    ? 'bg-primary text-primary-foreground hover:opacity-90'
                    : 'border border-border text-foreground hover:bg-accent'
                }`}
              >
                {loading ? 'Creating workspace...' : plan.btnLabel}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
