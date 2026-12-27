import React from 'react';
import { PowerUpType } from '../game/types';

export function TitleEmblem() {
  return (
    <div className="flex flex-col items-center select-none">
      <svg
        width="108"
        height="108"
        viewBox="0 0 108 108"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mb-4"
        aria-hidden="true"
      >
        <circle cx="54" cy="54" r="48" stroke="#C9A255" strokeWidth="1.2" strokeOpacity="0.65" />
        <circle cx="54" cy="54" r="41" stroke="#F2ECE1" strokeWidth="0.8" strokeOpacity="0.28" strokeDasharray="3 5" />
        <polygon points="54,11 91,75 17,75" stroke="#E4C57E" strokeWidth="2" fill="rgba(201,162,85,0.06)" />
        <polygon points="54,32 72,64 36,64" stroke="#59C2B5" strokeWidth="1.5" fill="rgba(14,19,27,0.72)" />
        <polygon points="54,97 17,33 91,33" stroke="#C9A255" strokeWidth="1" strokeOpacity="0.45" />
        <polygon points="54,44 62,54 54,64 46,54" fill="#E4C57E" stroke="#FFF8E8" strokeWidth="1" />
        <circle cx="54" cy="11" r="2.8" fill="#E4C57E" />
        <circle cx="91" cy="75" r="2.8" fill="#E4C57E" />
        <circle cx="17" cy="75" r="2.8" fill="#E4C57E" />
      </svg>
      <h1
        className="font-display text-4xl sm:text-6xl font-semibold tracking-[0.14em] text-[#F2ECE1] hud-text-shadow text-center"
        style={{ textWrap: 'balance' }}
      >
        PARADOX VAULT
      </h1>
    </div>
  );
}

export function VitalityPip({ filled }: { filled: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <polygon
        points="12,2 21,12 12,22 3,12"
        stroke={filled ? '#FFF3D4' : 'rgba(201,162,85,0.38)'}
        strokeWidth="1.8"
        fill={filled ? '#D8B464' : 'rgba(13,18,26,0.7)'}
      />
      {filled && <polygon points="12,6.5 16.5,12 12,17.5 7.5,12" fill="#FFF8E6" fillOpacity="0.45" />}
    </svg>
  );
}

export function PowerUpIcon({ kind, size = 20 }: { kind: PowerUpType; size?: number }) {
  if (kind === 'phase') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" stroke="#7DD3C8" strokeWidth="1.8" strokeDasharray="3 2.5" />
        <polygon points="12,6 17,12 12,18 7,12" fill="#7DD3C8" fillOpacity="0.28" stroke="#E5FFFA" strokeWidth="1.4" />
      </svg>
    );
  }
  if (kind === 'echo') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" stroke="#E4C57E" strokeWidth="1.5" strokeOpacity="0.55" />
        <circle cx="12" cy="12" r="5.8" stroke="#E4C57E" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="2.2" fill="#FFF8E6" />
      </svg>
    );
  }
  if (kind === 'chrono') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <polygon points="12,2.5 20,7 20,17 12,21.5 4,17 4,7" stroke="#9AB8E8" strokeWidth="1.8" fill="rgba(154,184,232,0.14)" />
        <polyline points="12,7.5 12,12.2 15.8,14.5" stroke="#EBF2FF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8" stroke="#D98E67" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="3" fill="#FFD9C4" />
      <line x1="12" y1="1.8" x2="12" y2="6" stroke="#D98E67" strokeWidth="1.7" strokeLinecap="round" />
      <line x1="12" y1="18" x2="12" y2="22.2" stroke="#D98E67" strokeWidth="1.7" strokeLinecap="round" />
      <line x1="1.8" y1="12" x2="6" y2="12" stroke="#D98E67" strokeWidth="1.7" strokeLinecap="round" />
      <line x1="18" y1="12" x2="22.2" y2="12" stroke="#D98E67" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function ShardIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <polygon points="12,2 20,12 12,22 4,12" fill="#E4C57E" stroke="#FFF8E8" strokeWidth="1.6" />
    </svg>
  );
}

export function SealIcon({ solved }: { solved: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <polygon
        points="12,3 20.5,8 20.5,16 12,21 3.5,16 3.5,8"
        stroke={solved ? '#59C2B5' : 'rgba(228,197,126,0.55)'}
        strokeWidth="1.8"
        fill={solved ? 'rgba(89,194,181,0.32)' : 'rgba(13,18,26,0.6)'}
      />
      {solved && <polyline points="8.5,12 11,14.5 15.8,9.2" stroke="#E5FFFA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}
