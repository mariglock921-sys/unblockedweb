import React, { useState } from 'react';
import { Gamepad2, Headphones, MessageSquare, Tv } from 'lucide-react';

export const CoverVisual = ({ item, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const renderFallback = () => {
    const Icon =
      item.category === 'Music'
        ? Headphones
        : item.category === 'Video'
          ? Tv
          : item.category === 'Chat'
            ? MessageSquare
            : Gamepad2;

    if (item.id === 'tile-match') {
      return (
        <div
          className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-[#111722] ${className}`}
        >
          <svg
            viewBox="0 0 320 180"
            className="h-full w-full"
            aria-hidden="true"
          >
            <rect width="320" height="180" fill="#111722" />
            <g transform="translate(64, 26)">
              <rect x="0" y="0" width="56" height="56" rx="8" fill="#1C2433" stroke="#2D3748" />
              <polygon points="28,12 42,28 28,44 14,28" fill="none" stroke="#60A5FA" strokeWidth="2.5" />

              <rect x="68" y="0" width="56" height="56" rx="8" fill="#11241D" stroke="#10B981" />
              <circle cx="96" cy="28" r="13" fill="none" stroke="#34D399" strokeWidth="2.5" />

              <rect x="136" y="0" width="56" height="56" rx="8" fill="#1C2433" stroke="#2D3748" />
              <rect x="154" y="18" width="20" height="20" rx="3" fill="none" stroke="#475569" strokeWidth="2" />

              <rect x="0" y="68" width="56" height="56" rx="8" fill="#1C2433" stroke="#2D3748" />
              <rect x="18" y="86" width="20" height="20" rx="3" fill="none" stroke="#475569" strokeWidth="2" />

              <rect x="68" y="68" width="56" height="56" rx="8" fill="#11241D" stroke="#10B981" />
              <circle cx="96" cy="96" r="13" fill="none" stroke="#34D399" strokeWidth="2.5" />

              <rect x="136" y="68" width="56" height="56" rx="8" fill="#1C2433" stroke="#3B82F6" />
              <polygon points="164,80 178,108 150,108" fill="none" stroke="#F59E0B" strokeWidth="2.5" />
            </g>
          </svg>
        </div>
      );
    }

    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-[#161D29] text-[#94A3B8] ${className}`}
      >
        <Icon className="h-8 w-8 text-[#60A5FA]" strokeWidth={1.75} />
        <span className="text-xs font-medium text-[#CBD5E1]">{item.title}</span>
      </div>
    );
  };

  if (!item.coverImage || imgFailed) {
    return renderFallback();
  }

  return (
    <img
      src={item.coverImage}
      alt={item.title}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
};
