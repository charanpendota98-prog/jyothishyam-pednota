import React from 'react';

interface SectionCardProps {
  children: React.ReactNode;
  title: string;
  icon: React.ReactNode;
  titleColor?: string;
  className?: string;
  actions?: React.ReactNode;
}

export function SectionCard({
  children,
  title,
  icon,
  titleColor = '#C9A96E',
  className = '',
  actions,
}: SectionCardProps) {
  return (
    <div className={`bg-[#090C18]/50 border border-white/10 rounded-2xl p-5 sm:p-6 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span className={`text-lg ${titleColor}`}>{icon}</span>
          <h3 className="text-base font-display font-bold text-[#F4F0E8]">{title}</h3>
        </div>
        {actions && <div className="flex gap-2">{actions}</div>}
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}