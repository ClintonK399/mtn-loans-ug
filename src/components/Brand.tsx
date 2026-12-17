import React from 'react';

export function UgandaFlag({ className = 'w-5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 640 426" className={className} aria-label="Uganda Flag">
      <rect width="640" height="426" fill="#000" />
      <rect y="71" width="640" height="71" fill="#FCDC04" />
      <rect y="142" width="640" height="71" fill="#D90000" />
      <rect y="213" width="640" height="71" fill="#000" />
      <rect y="284" width="640" height="71" fill="#FCDC04" />
      <rect y="355" width="640" height="71" fill="#D90000" />
      <circle cx="320" cy="213" r="56" fill="#fff" />
      <path
        d="M305 185c8-6 20-6 28 0l6 12c4 8 4 18 0 26l-8 14h-28l-8-14c-4-8-4-18 0-26l10-12z"
        fill="#9CA3AF"
      />
      <path d="M312 195h14l4 18h-22z" fill="#D90000" />
    </svg>
  );
}

export function MomoLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dims =
    size === 'lg'
      ? 'w-16 h-16 rounded-2xl text-sm'
      : size === 'sm'
      ? 'w-10 h-10 rounded-xl text-[11px]'
      : 'w-11 h-11 rounded-xl text-xs';

  return (
    <div
      className={`${dims} bg-[#fcd116] flex items-center justify-center font-extrabold text-black shadow-sm select-none shrink-0`}
    >
      MoMo
    </div>
  );
}