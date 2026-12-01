import React, { useState } from 'react';
import { useOnboarding } from '../context/OnboardingContext';
import { Check } from 'lucide-react';
import StepLayout from '../components/StepLayout';
import type { TeamSize } from '../types';

const OPTIONS: TeamSize[] = ['Just me', '2–10', '11–50', '51–200', '200+'];

export default function Step4TeamSize() {
  const { data, setData, goNext, goBack } = useOnboarding();
  const [error, setError] = useState('');

  const handleContinue = () => {
    if (!data.teamSize) { setError('Please select your team size'); return; }
    goNext();
  };

  const handleSelect = (size: TeamSize) => {
    setData({ teamSize: size });
    setError('');
  };

  return (
    <StepLayout
      title="How big is your team?"
      subtitle="This helps us configure user roles and permissions correctly."
      onContinue={handleContinue}
      onBack={goBack}
    >
      <div className="flex flex-col gap-2.5 mt-1">
        {OPTIONS.map((size) => {
          const isSelected = data.teamSize === size;
          return (
            <button
              key={size}
              type="button"
              onClick={() => handleSelect(size)}
              className={`flex items-center justify-between w-full px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
                isSelected
                  ? 'border-primary bg-primary/5 text-foreground'
                  : 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-accent/50'
              }`}
            >
              {size}
              {isSelected && <Check size={18} className="text-primary" strokeWidth={2.5} />}
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </StepLayout>
  );
}
