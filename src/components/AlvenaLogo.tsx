import React from 'react';
import { cn } from '../lib/utils';

interface AlvenaLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  subtitle?: string;
  className?: string;
}

const sizeMap = {
  sm: { box: 'w-8 h-8 rounded-[10px]', svg: 'w-5 h-5', text: 'text-base', sub: 'text-[10px]' },
  md: { box: 'w-10 h-10 rounded-[13px]', svg: 'w-6 h-6', text: 'text-lg', sub: 'text-[11px]' },
  lg: { box: 'w-12 h-12 rounded-[16px]', svg: 'w-7 h-7', text: 'text-xl', sub: 'text-xs' },
  xl: { box: 'w-14 h-14 rounded-[18px]', svg: 'w-8 h-8', text: 'text-2xl', sub: 'text-xs' },
};

/**
 * Brand logo component used across Login, Sidebar, and Navbar.
 * Replace the inline SVG with <img src="/alvena-logo.png" ... /> to swap in a custom raster logo.
 */
export const AlvenaLogo: React.FC<AlvenaLogoProps> = ({
  size = 'md',
  showText = true,
  subtitle,
  className,
}) => {
  const s = sizeMap[size];

  return (
    <div className={cn('inline-flex items-center gap-3 select-none', className)}>
      <div
        className={cn(
          'relative flex items-center justify-center bg-gradient-to-br from-[#FDB813] via-[#FF9800] to-[#FF6A00] shadow-glow shrink-0 overflow-hidden',
          s.box
        )}
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/25 to-white/40 pointer-events-none" />
        <svg
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={cn('relative z-10', s.svg)}
          aria-label="ALVENA logo mark"
        >
          {/* Shield halo */}
          <path
            d="M18 3L30 8.2V17.4C30 24.7 24.8 30.8 18 33C11.2 30.8 6 24.7 6 17.4V8.2L18 3Z"
            fill="white"
            fillOpacity="0.16"
            stroke="white"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Stylized A vault emblem */}
          <path
            d="M18 9.2L24.8 24.8H21.2L19.7 21.1H16.3L14.8 24.8H11.2L18 9.2ZM18 14.3L16.9 18.2H19.1L18 14.3Z"
            fill="white"
          />
          <circle cx="18" cy="24.2" r="1.4" fill="#FDB813" />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col leading-none">
          <span className={cn('font-extrabold tracking-tight text-alvena-ink', s.text)}>
            ALVENA
          </span>
          {subtitle && (
            <span className={cn('font-medium text-alvena-muted mt-0.5 tracking-wide', s.sub)}>
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
