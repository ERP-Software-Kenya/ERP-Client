import React, { useState } from 'react';
import { useOnboarding } from '../context/OnboardingContext';
import StepLayout from '../components/StepLayout';
import type { BusinessType } from '../types';

const OPTIONS: { type: BusinessType; desc: string; icon: string }[] = [
  { type: 'Retail', desc: 'Selling products directly to consumers', icon: '🛍️' },
  { type: 'Wholesale', desc: 'Selling in bulk to other businesses', icon: '📦' },
  { type: 'Manufacturing', desc: 'Producing goods from raw materials', icon: '🏭' },
  { type: 'Services', desc: 'Providing professional services', icon: '🤝' },
  { type: 'E-commerce', desc: 'Online sales and fulfillment', icon: '🌐' },
  { type: 'Other', desc: 'Different business model', icon: '✨' },
];

export default function Step3BusinessType() {
  const { data, setData, goNext, goBack } = useOnboarding();
  const [error, setError] = useState('');

  const handleContinue = () => {
    if (!data.businessType) { setError('Please select a business type'); return; }
    goNext();
  };

  const handleSelect = (type: BusinessType) => {
    setData({ businessType: type });
    setError('');
  };

  return (
    <StepLayout
      title="What's your core business?"
      subtitle="We'll tailor the ERP modules based on your operational focus."
      onContinue={handleContinue}
      onBack={goBack}
    >
      <div className="grid grid-cols-2 gap-3 mt-1">
        {OPTIONS.map((opt) => {
          const isSelected = data.businessType === opt.type;
          return (
            <button
              key={opt.type}
              type="button"
              onClick={() => handleSelect(opt.type)}
              className={`flex flex-col items-start p-4 rounded-xl border-2 text-left transition-all ${
                isSelected
                  ? 'border-primary bg-primary/5'
                  : 'border-border bg-card hover:border-primary/40 hover:bg-accent/50'
              }`}
            >
              <span className="text-2xl mb-2">{opt.icon}</span>
              <span className="text-sm font-semibold text-foreground">{opt.type}</span>
              <span className="text-xs text-muted-foreground mt-0.5 leading-snug">{opt.desc}</span>
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </StepLayout>
  );
}
