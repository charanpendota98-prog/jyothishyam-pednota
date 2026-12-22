import React from 'react';

interface SelectProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  className?: string;
  required?: boolean;
}

export function Select({
  label,
  value,
  onChange,
  options,
  className = '',
  required = false,
}: SelectProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="block text-[11px] font-semibold text-[#EDE8E0]/80">
          {label} {required && <span className="text-[#C9A96E]">*</span>}
        </label>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className={`w-full bg-[#090C18] border border-white/15 rounded-lg px-3 py-2 text-xs text-[#EDE8E0] focus:outline-none focus:border-[#C9A96E] transition-colors ${className}`}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}