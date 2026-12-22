import React from 'react';

interface InputProps {
  label?: string;
  value: string | number;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  className?: string;
  required?: boolean;
  error?: string;
  step?: string | number;
  min?: number | string;
  max?: number | string;
}

export function Input({
  label,
  value,
  onChange,
  type = 'text',
  placeholder = '',
  className = '',
  required = false,
  error,
  step,
  min,
  max,
}: InputProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="block text-[11px] font-semibold text-[#EDE8E0]/80">
          {label} {required && <span className="text-[#C9A96E]">*</span>}
        </label>
      )}
      <input
        type={type}
        value={typeof value === 'number' ? String(value) : value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        step={step}
        min={min}
        max={max}
        className={`w-full bg-[#090C18] border border-white/15 rounded-lg px-3 py-2 text-xs text-[#EDE8E0] focus:outline-none focus:border-[#C9A96E] transition-colors ${error ? 'border-[#D47B7B]' : ''} ${className}`}
      />
      {error && <span className="text-[10px] text-[#D47B7B]">{error}</span>}
    </div>
  );
}