import React from 'react';

interface JathakaSectionCardProps {
  children: React.ReactNode;
  title: string;
  icon: React.ReactNode;
  saveLabel?: string;
  searchLabel?: string;
  onSave?: () => void;
  onSearch?: () => void;
  className?: string;
}

export function JathakaSectionCard({
  children,
  title,
  icon,
  saveLabel = 'Save',
  searchLabel = 'Search',
  onSave,
  onSearch,
  className = '',
}: JathakaSectionCardProps) {
  return (
    <div className={`bg-[#090C18]/40 border border-[#C9A96E]/25 rounded-2xl p-5 sm:p-6 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xl text-[#C9A96E]">{icon}</span>
          <h3 className="text-lg font-display font-bold text-[#F4F0E8]">{title}</h3>
        </div>
        <div className="flex gap-2 sm:gap-3">
          {onSearch && (
            <button
              onClick={onSearch}
              className="px-4 py-2 bg-[#0F1326] border border-[#5BBFB5]/40 text-[#5BBFB5] text-xs font-bold rounded-xl hover:bg-[#5BBFB5]/20 hover:border-[#5BBFB5] transition-colors flex items-center gap-1.5"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {searchLabel}
            </button>
          )}
          {onSave && (
            <button
              onClick={onSave}
              className="px-4 py-2 bg-[#C9A96E] text-[#090C18] text-xs font-bold rounded-xl hover:bg-[#d8b97e] hover:shadow-[0_0_15px_rgba(201,169,110,0.6)] transition-colors flex items-center gap-1.5"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              {saveLabel}
            </button>
          )}
        </div>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}