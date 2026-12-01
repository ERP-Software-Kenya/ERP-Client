import React from 'react';
import { X } from 'lucide-react';
import { OnboardingProvider, useOnboarding } from './context/OnboardingContext';
import Step1Account from './steps/Step1Account';
import Step2OrgSetup from './steps/Step2OrgSetup';
import Step3BusinessType from './steps/Step3BusinessType';
import Step4TeamSize from './steps/Step4TeamSize';
import Step5Modules from './steps/Step5Modules';
import Step6HowYouSell from './steps/Step6HowYouSell';
import Step7Pricing from './steps/Step7Pricing';
import Step8Done from './steps/Step8Done';

function StepView() {
  const { step } = useOnboarding();
  switch (step) {
    case 1: return <Step1Account />;
    case 2: return <Step2OrgSetup />;
    case 3: return <Step3BusinessType />;
    case 4: return <Step4TeamSize />;
    case 5: return <Step5Modules />;
    case 6: return <Step6HowYouSell />;
    case 7: return <Step7Pricing />;
    case 8: return <Step8Done />;
    default: return <Step1Account />;
  }
}

function ModalInner({ onClose }: { onClose: () => void }) {
  const { step } = useOnboarding();
  const isDone = step === 8;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="1" y="1" width="5" height="5" rx="1" fill="white" fillOpacity="0.9" />
              <rect x="8" y="1" width="5" height="5" rx="1" fill="white" fillOpacity="0.6" />
              <rect x="1" y="8" width="5" height="5" rx="1" fill="white" fillOpacity="0.6" />
              <rect x="8" y="8" width="5" height="5" rx="1" fill="white" fillOpacity="0.3" />
            </svg>
          </div>
          <span className="text-sm font-semibold text-foreground">Onboard New Organization</span>
        </div>
        {!isDone && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            title="Close"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-lg mx-auto px-6 py-8 h-full">
          <StepView />
        </div>
      </div>
    </div>
  );
}

interface OrgOnboardingModalProps {
  open: boolean;
  onClose: () => void;
}

export function OrgOnboardingModal({ open, onClose }: OrgOnboardingModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[200] bg-background flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Onboard New Organization"
    >
      <OnboardingProvider onClose={onClose} initialStep={1}>
        <ModalInner onClose={onClose} />
      </OnboardingProvider>
    </div>
  );
}
