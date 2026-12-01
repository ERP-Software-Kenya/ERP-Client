import React, { ReactNode } from 'react';
import ProgressBar from './ProgressBar';

interface StepLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  onContinue: () => void;
  onBack?: () => void;
  continueLabel?: string;
  isContinueDisabled?: boolean;
  isLoading?: boolean;
}

export default function StepLayout({
  title,
  subtitle,
  children,
  onContinue,
  onBack,
  continueLabel = 'Continue',
  isContinueDisabled = false,
  isLoading = false,
}: StepLayoutProps) {
  return (
    <div className="flex flex-col h-full">
      <div className="mb-6">
        <ProgressBar />
      </div>

      <h1 className="text-2xl font-bold text-foreground mb-1.5 leading-tight">{title}</h1>
      <p className="text-sm text-muted-foreground mb-6">{subtitle}</p>

      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        {children}
      </div>

      <div className="mt-8 flex gap-3">
        <button
          type="button"
          onClick={onContinue}
          disabled={isContinueDisabled || isLoading}
          className="flex-1 h-10 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
        >
          {isLoading ? 'Loading...' : continueLabel}
        </button>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="h-10 px-5 rounded-lg border border-border text-foreground text-sm font-medium hover:bg-accent transition-colors"
          >
            Back
          </button>
        )}
      </div>
    </div>
  );
}
