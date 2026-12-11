import React from 'react';

interface LogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}

export const Logo: React.FC<LogoProps> = ({ variant = 'dark', size = 'md' }) => {
  const iconSize = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-xl bg-gradient-to-br from-navy-900 via-royal-600 to-tealaccent-600 flex items-center justify-center shadow-sm border border-white/10`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="w-5 h-5 text-white"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 17h18" />
          <path d="M5 17v-3a7 7 0 0 1 14 0v3" />
          <path d="M9 17v-2a3 3 0 0 1 6 0v2" />
          <circle cx="12" cy="6" r="1.3" fill="currentColor" stroke="none" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`${textSize} font-bold tracking-tight ${
            variant === 'light' ? 'text-white' : 'text-navy-900'
          }`}
        >
          Credit<span className={variant === 'light' ? 'text-tealaccent-500' : 'text-royal-600'}>Bridge</span>
        </span>
      </div>
    </div>
  );
};
