import React from 'react';

interface ButtonProps {
  children: React.ReactNode;
  onClick?: (e?: React.MouseEvent) => void;
  className?: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  disabled?: boolean;
}

export function Button({
  children,
  onClick,
  className = '',
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  disabled = false,
}: ButtonProps) {
  const baseStyles =
    'inline-flex items-center justify-center gap-2 rounded-xl font-bold transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary:
      'bg-[#C9A96E] text-[#090C18] hover:bg-[#d8b97e] hover:shadow-[0_0_15px_rgba(201,169,110,0.6)]',
    secondary:
      'bg-[#0F1326] border border-[#C9A96E]/40 text-[#EDE8E0] hover:bg-[#C9A96E]/20 hover:border-[#C9A96E]',
    ghost:
      'bg-transparent border border-white/10 text-[#EDE8E0]/80 hover:bg-white/10 hover:border-[#C9A96E]/50 hover:text-[#EDE8E0]',
    danger:
      'bg-[#D47B7B]/20 text-[#D47B7B] border border-[#D47B7B]/40 hover:bg-[#D47B7B]/40 hover:text-[#F4A261]',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {icon && iconPosition === 'left' && <span className="shrink-0">{icon}</span>}
      {children}
      {icon && iconPosition === 'right' && <span className="shrink-0">{icon}</span>}
    </button>
  );
}