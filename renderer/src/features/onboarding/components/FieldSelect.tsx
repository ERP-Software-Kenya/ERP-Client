import React from 'react';

interface Option {
  value: string;
  label: string;
}

interface FieldSelectProps {
  label?: string;
  error?: string;
  placeholder?: string;
  options: (string | Option)[];
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
}

export default function FieldSelect({
  label,
  error,
  placeholder,
  options,
  value,
  onChange,
  className,
}: FieldSelectProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-sm font-medium text-foreground">{label}</label>}
      <select
        value={value}
        onChange={onChange}
        className={`flex h-9 w-full rounded-md border ${error ? 'border-destructive' : 'border-input'} bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50${className ? ` ${className}` : ''}`}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => {
          if (typeof opt === 'string') {
            return <option key={opt} value={opt}>{opt}</option>;
          }
          return <option key={opt.value} value={opt.value}>{opt.label}</option>;
        })}
      </select>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
