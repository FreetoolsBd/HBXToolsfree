import React from 'react';

interface HbxLogoProps {
  className?: string;
}

export default function HbxLogo({ className = 'w-9 h-9' }: HbxLogoProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Crisp circular badge */}
      <circle cx="50" cy="50" r="47.25" fill="#eef4f8" stroke="#cbd5e1" strokeWidth="1.5" />

      {/* Spider Head & Pincers */}
      <path
        d="M44.5 27.5 L46.5 21.5 L49.2 25.5 L50.8 25.5 L53.5 21.5 L55.5 27.5 L55.5 34.5 L50 38.5 L44.5 34.5 Z"
        fill="#0b1a2b"
      />

      {/* Central Thorax Core */}
      <ellipse cx="50" cy="48.5" rx="8.5" ry="9.5" fill="#0b1a2b" />

      {/* Diamond Abdomen */}
      <path d="M50 56 L61.5 68 L50 81 L38.5 68 Z" fill="#0b1a2b" />

      {/* Left 4 Geometric Spider Legs */}
      <path d="M44 43.5 L28 31.5 L34.5 16.5 L37.2 18.2 L32.2 30.2 L45.5 40 Z" fill="#0b1a2b" />
      <path d="M42.5 47 L20 39 L24.5 22 L27.3 23.5 L24.2 37.2 L43.5 43.5 Z" fill="#0b1a2b" />
      <path d="M42.5 50.5 L20 58.5 L24.5 75.5 L27.3 74 L24.2 60.3 L43.5 54 Z" fill="#0b1a2b" />
      <path d="M44 54 L28 66 L34.5 81 L37.2 79.3 L32.2 67.3 L45.5 57.5 Z" fill="#0b1a2b" />

      {/* Right 4 Geometric Spider Legs */}
      <path d="M56 43.5 L72 31.5 L65.5 16.5 L62.8 18.2 L67.8 30.2 L54.5 40 Z" fill="#0b1a2b" />
      <path d="M57.5 47 L80 39 L75.5 22 L72.7 23.5 L75.8 37.2 L56.5 43.5 Z" fill="#0b1a2b" />
      <path d="M57.5 50.5 L80 58.5 L75.5 75.5 L72.7 74 L75.8 60.3 L56.5 54 Z" fill="#0b1a2b" />
      <path d="M56 54 L72 66 L65.5 81 L62.8 79.3 L67.8 67.3 L54.5 57.5 Z" fill="#0b1a2b" />

      {/* Sky-Blue X Overlay */}
      <path d="M36 33.5 L64 63.5" stroke="#45a7de" strokeWidth="6.8" strokeLinecap="butt" />
      <path d="M64 33.5 L36 63.5" stroke="#45a7de" strokeWidth="6.8" strokeLinecap="butt" />
    </svg>
  );
}
