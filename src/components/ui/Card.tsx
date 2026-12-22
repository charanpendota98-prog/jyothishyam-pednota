import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  titleIcon?: React.ReactNode;
  borderColor?: string;
  padding?: string;
}

export function Card({
  children,
  className = '',
  title,
  titleIcon,
  borderColor = '#C9A96E',
  padding = 'p-5 sm:p-6',
}: CardProps) {
  return (
    <div
      className={`bg-[#090C18]/50 border border-[${borderColor}]/35 rounded-2xl ${padding} ${className}`}
    >
      {title && (
        <div className="flex items-center gap-2 mb-4">
          {titleIcon && <span className="text-[#C9A96E]">{titleIcon}</span>}
          <h3 className="text-xs font-bold tracking-wider text-[#C9A96E] uppercase">{title}</h3>
        </div>
      )}
      {children}
    </div>
  );
}