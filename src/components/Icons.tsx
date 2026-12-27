import React from 'react';
import { PowerUpType } from '../game/types';

export function TitleEmblem() {
  // A broken Sierpinski diagram, drawn as if etched: one side left open,
  // line weights uneven, a single vermilion mark where the player starts.
  return (
    <svg
      width="96"
      height="84"
      viewBox="0 0 96 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M48 6 L88 76 L14 76" stroke="#C8A35F" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M48 6 L26 42 L70 42 Z" stroke="#ECE2D0" strokeWidth="1.1" strokeOpacity="0.75" />
      <path d="M26 42 L14 76 L48 76 Z" stroke="#A9824A" strokeWidth="1.4" />
      <path d="M70 42 L88 76 L58 76" stroke="#6FA292" strokeWidth="1.4" />
      <path d="M48 24 L59 42 L37 42 Z" stroke="#A9824A" strokeWidth="1" />
      <path d="M31 59 L37 76 M65 59 L58 76" stroke="#ECE2D0" strokeWidth="0.9" strokeOpacity="0.55" />
      <circle cx="48" cy="63" r="3.4" fill="#B6533C" />
      <path d="M6 80 H90" stroke="#A9824A" strokeWidth="1" strokeOpacity="0.6" />
    </svg>
  );
}

export function VitalityPip({ filled }: { filled: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <polygon
        points="12,2 21,12 12,22 3,12"
        stroke={filled ? '#EFE0BC' : 'rgba(169,130,74,0.38)'}
        strokeWidth="1.8"
        fill={filled ? '#B89454' : 'rgba(23,19,16,0.7)'}
      />
      {filled && <polygon points="12,6.5 16.5,12 12,17.5 7.5,12" fill="#F4EAD2" fillOpacity="0.45" />}
    </svg>
  );
}

export function PowerUpIcon({ kind, size = 20 }: { kind: PowerUpType; size?: number }) {
  if (kind === 'phase') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" stroke="#8FB8A6" strokeWidth="1.8" strokeDasharray="3 2.5" />
        <polygon points="12,6 17,12 12,18 7,12" fill="#8FB8A6" fillOpacity="0.28" stroke="#DDE8D8" strokeWidth="1.4" />
      </svg>
    );
  }
  if (kind === 'echo') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" stroke="#C8A35F" strokeWidth="1.5" strokeOpacity="0.55" />
        <circle cx="12" cy="12" r="5.8" stroke="#C8A35F" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="2.2" fill="#F4EAD2" />
      </svg>
    );
  }
  if (kind === 'chrono') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <polygon points="12,2.5 20,7 20,17 12,21.5 4,17 4,7" stroke="#97A08F" strokeWidth="1.8" fill="rgba(154,184,232,0.14)" />
        <polyline points="12,7.5 12,12.2 15.8,14.5" stroke="#E3E6D8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8" stroke="#BE7A52" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="3" fill="#E8C9B0" />
      <line x1="12" y1="1.8" x2="12" y2="6" stroke="#BE7A52" strokeWidth="1.7" strokeLinecap="round" />
      <line x1="12" y1="18" x2="12" y2="22.2" stroke="#BE7A52" strokeWidth="1.7" strokeLinecap="round" />
      <line x1="1.8" y1="12" x2="6" y2="12" stroke="#BE7A52" strokeWidth="1.7" strokeLinecap="round" />
      <line x1="18" y1="12" x2="22.2" y2="12" stroke="#BE7A52" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function ShardIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <polygon points="12,2 20,12 12,22 4,12" fill="#C8A35F" stroke="#F4EAD2" strokeWidth="1.6" />
    </svg>
  );
}

export function SealIcon({ solved }: { solved: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <polygon
        points="12,3 20.5,8 20.5,16 12,21 3.5,16 3.5,8"
        stroke={solved ? '#6FA292' : 'rgba(200,163,95,0.55)'}
        strokeWidth="1.8"
        fill={solved ? 'rgba(89,194,181,0.32)' : 'rgba(23,19,16,0.6)'}
      />
      {solved && <polyline points="8.5,12 11,14.5 15.8,9.2" stroke="#DDE8D8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}
