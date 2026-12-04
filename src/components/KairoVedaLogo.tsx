import React, { useId } from 'react';

interface KairoVedaLogoProps {
  className?: string;
}

export const KairoVedaLogo: React.FC<KairoVedaLogoProps> = ({ className = 'w-9 h-9' }) => {
  const uid = useId().replace(/:/g, '');

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={`${uid}-core`} x1="60" y1="20" x2="60" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0" />
          <stop offset="35%" stopColor="#10b981" />
          <stop offset="65%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-left`} x1="34" y1="22" x2="57" y2="98" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#27272a" />
          <stop offset="100%" stopColor="#090d0c" />
        </linearGradient>
        <linearGradient id={`${uid}-right`} x1="86" y1="22" x2="63" y2="98" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#18181b" />
          <stop offset="100%" stopColor="#050807" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="16" y1="88" x2="104" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="50%" stopColor="#fcd34d" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="116" height="116" rx="28" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
      <rect x="52" y="22" width="16" height="76" rx="4" fill={`url(#${uid}-core)`} />
      <polygon points="36,34 57,22 57,98 36,98" fill={`url(#${uid}-left)`} />
      <polygon points="63,22 84,34 84,98 63,98" fill={`url(#${uid}-right)`} />
      <path
        d="M18 86C12 72 34 50 62 36C88 23 108 24 102 38C98 48 80 62 56 76C34 88 21 94 18 86Z"
        stroke={`url(#${uid}-gold)`}
        strokeWidth="4.5"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
};
