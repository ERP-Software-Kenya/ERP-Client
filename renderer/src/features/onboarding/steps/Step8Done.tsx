import React from 'react';
import { useOnboarding } from '../context/OnboardingContext';
import { CheckCircle } from 'lucide-react';

export default function Step8Done() {
  const { data, backendUser, onClose } = useOnboarding();
  const displayName = backendUser?.organization?.name?.trim() || data.orgName.trim() || 'Your Organization';
  const firstName = backendUser?.firstName?.trim() || data.firstName.trim() || 'Admin';

  const actionCards: { icon: string; title: string; desc: string }[] = [];
  if (data.modules.includes('inventory')) {
    actionCards.push({ icon: '📦', title: 'Add your first product', desc: 'Build your inventory catalog' });
  }
  if (data.modules.includes('sales') || data.modules.includes('accounting')) {
    actionCards.push({ icon: '🧾', title: 'Create an invoice', desc: 'Send your first professional invoice' });
  }
  if (data.modules.includes('fleet')) {
    actionCards.push({ icon: '🚚', title: 'Add your first vehicle', desc: 'Set up fleet management' });
  }
  if (data.modules.includes('crm')) {
    actionCards.push({ icon: '👤', title: 'Add a customer', desc: 'Start building your customer base' });
  }
  if (actionCards.length === 0) {
    actionCards.push({ icon: '⚙️', title: 'Configure Settings', desc: 'Review your workspace configuration' });
  }

  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-4 py-8">
      <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
        <CheckCircle size={32} className="text-primary" strokeWidth={1.5} />
      </div>

      <div className="inline-flex items-center gap-1.5 bg-primary/10 text-primary text-xs font-semibold px-3 py-1 rounded-full mb-3">
        <span>✅</span>
        <span>Ready to go!</span>
      </div>

      <h1 className="text-2xl font-bold text-foreground mb-2">
        {displayName} is live!
      </h1>
      <p className="text-muted-foreground text-sm mb-6 max-w-xs">
        You're all set, {firstName}. The workspace has been configured and is ready to use.
      </p>

      {data.modules.length > 0 && (
        <div className="flex flex-wrap justify-center gap-1.5 mb-6">
          {data.modules.map((m) => (
            <span key={m} className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium">
              {m}
            </span>
          ))}
        </div>
      )}

      <div className="w-full max-w-sm space-y-2 mb-6">
        {actionCards.slice(0, 3).map((card) => (
          <div key={card.title} className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card text-left">
            <span className="text-xl">{card.icon}</span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-foreground">{card.title}</div>
              <div className="text-xs text-muted-foreground">{card.desc}</div>
            </div>
            <span className="text-muted-foreground text-sm">→</span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="h-10 px-8 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
      >
        Close & Continue
      </button>
      <p className="text-xs text-muted-foreground mt-2">The new organization is now accessible from the ERP.</p>
    </div>
  );
}
