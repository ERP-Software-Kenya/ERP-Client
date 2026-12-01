import React from 'react';
import { Check } from 'lucide-react';
import { useOnboarding } from '../context/OnboardingContext';

const STEP_LABELS = ['Account', 'Workspace', 'Business', 'Team', 'Modules', 'Sales'];

export default function ProgressBar() {
  const { step } = useOnboarding();
  const showBar = step > 0 && step < 7;
  if (!showBar) return null;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      {STEP_LABELS.map((label, idx) => {
        const stepNum = idx + 1;
        const isDone = step > stepNum;
        const isCurrent = step === stepNum;
        return (
          <React.Fragment key={label}>
            <div
              title={label}
              style={{
                position: 'relative',
                width: isCurrent ? 28 : 22,
                height: isCurrent ? 28 : 22,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
                background: isDone || isCurrent
                  ? 'var(--color-primary)'
                  : 'var(--color-muted)',
                border: isCurrent
                  ? `2px solid var(--color-primary)`
                  : isDone
                    ? 'none'
                    : `1.5px solid var(--color-border)`,
                boxShadow: isCurrent ? '0 0 0 3px color-mix(in srgb, var(--color-primary) 20%, transparent)' : 'none',
              }}
            >
              {isDone ? (
                <Check size={12} color="#fff" strokeWidth={3} />
              ) : (
                <span
                  style={{
                    fontSize: isCurrent ? '0.6875rem' : '0.625rem',
                    fontWeight: 700,
                    color: isCurrent ? '#fff' : 'var(--color-muted-foreground)',
                    lineHeight: 1,
                    userSelect: 'none',
                  }}
                >
                  {stepNum}
                </span>
              )}
            </div>
            {idx < STEP_LABELS.length - 1 && (
              <div
                style={{
                  height: 2,
                  width: 12,
                  borderRadius: 1,
                  background: step > stepNum ? 'var(--color-primary)' : 'var(--color-muted)',
                  transition: 'background 0.4s ease',
                  flexShrink: 0,
                }}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
