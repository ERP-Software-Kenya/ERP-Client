import React, { useState } from 'react';
import { useOnboarding } from '../context/OnboardingContext';
import { Check } from 'lucide-react';
import StepLayout from '../components/StepLayout';
import type { SalesMethod } from '../types';

const OPTIONS: { method: SalesMethod; icon: string; desc: string }[] = [
  { method: 'In-store / POS', icon: '🏪', desc: 'Physical retail location' },
  { method: 'Online', icon: '🛒', desc: 'E-commerce website or marketplace' },
  { method: 'Both (In-store + Online)', icon: '🔄', desc: 'Omnichannel retail' },
  { method: 'B2B Sales', icon: '🤝', desc: 'Direct sales to other businesses' },
];

export default function Step6HowYouSell() {
  const { data, setData, goNext, goBack } = useOnboarding();
  const [error, setError] = useState('');

  const handleContinue = () => {
    if (!data.salesMethod) { setError('Please select how you sell'); return; }
    goNext();
  };

  const handleSelect = (method: SalesMethod) => {
    setData({ salesMethod: method });
    setError('');
  };

  return (
    <StepLayout
      title="How do you sell?"
      subtitle="We'll set up your sales channels accordingly."
      onContinue={handleContinue}
      onBack={goBack}
    >
      <div className="flex flex-col gap-2.5 mt-1">
        {OPTIONS.map((opt) => {
          const isSelected = data.salesMethod === opt.method;
          return (
            <button
              key={opt.method}
              type="button"
              onClick={() => handleSelect(opt.method)}
              className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl border-2 text-left transition-all ${
                isSelected
                  ? 'border-primary bg-primary/5'
                  : 'border-border bg-card hover:border-primary/40 hover:bg-accent/50'
              }`}
            >
              <span className="text-xl">{opt.icon}</span>
              <div className="flex-1">
                <div className="text-sm font-medium text-foreground">{opt.method}</div>
                <div className="text-xs text-muted-foreground">{opt.desc}</div>
              </div>
              {isSelected && <Check size={18} className="text-primary shrink-0" strokeWidth={2.5} />}
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </StepLayout>
  );
}
