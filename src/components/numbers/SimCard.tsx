import React, { useId } from 'react';

// Miniatura de chip (SIM) pintada com a cor da operadora e o nome dela
// escrito embaixo. Operadora desconhecida vira um chip cinza "CHIP".

interface CarrierStyle {
  name: string;
  body: string;
  /** cor do texto da operadora */
  ink: string;
}

const CARRIERS: { match: RegExp; style: CarrierStyle }[] = [
  { match: /claro/i, style: { name: 'CLARO', body: '#E1251B', ink: '#ffffff' } },
  { match: /tim/i, style: { name: 'TIM', body: '#1D4F9C', ink: '#ffffff' } },
  { match: /vivo/i, style: { name: 'VIVO', body: '#6E1E99', ink: '#ffffff' } },
  { match: /\boi\b/i, style: { name: 'OI', body: '#F3C300', ink: '#3b2a00' } },
  { match: /algar/i, style: { name: 'ALGAR', body: '#00965E', ink: '#ffffff' } },
  { match: /nextel/i, style: { name: 'NEXTEL', body: '#F26722', ink: '#ffffff' } },
];

const UNKNOWN: CarrierStyle = { name: 'CHIP', body: '#A1A1AA', ink: '#ffffff' };

export function carrierStyle(carrier?: string): CarrierStyle {
  if (!carrier?.trim()) return UNKNOWN;
  const found = CARRIERS.find((c) => c.match.test(carrier));
  return found ? found.style : { ...UNKNOWN, name: carrier.trim().toUpperCase().slice(0, 7) };
}

export function SimCard({ carrier, className }: { carrier?: string; className?: string }) {
  const s = carrierStyle(carrier);
  const id = useId().replace(/:/g, '');
  // nomes de 5+ letras são esticados/apertados pra ocupar a largura toda
  const wide = s.name.length >= 5;

  return (
    <svg viewBox="0 0 32 40" className={className} role="img" aria-label={`Chip ${s.name}`}>
      <defs>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6dc8c" />
          <stop offset="1" stopColor="#d4a93c" />
        </linearGradient>
      </defs>
      {/* corpo do chip, com o canto cortado */}
      <path d="M6 .5h15.5l10 10V34a5.5 5.5 0 0 1-5.5 5.5H6A5.5 5.5 0 0 1 .5 34V6A5.5 5.5 0 0 1 6 .5Z" fill={s.body} />
      <path d="M6 .5h15.5l10 10V34a5.5 5.5 0 0 1-5.5 5.5H6A5.5 5.5 0 0 1 .5 34V6A5.5 5.5 0 0 1 6 .5Z" fill={`url(#b${id})`} />
      <path
        d="M6 .5h15.5l10 10V34a5.5 5.5 0 0 1-5.5 5.5H6A5.5 5.5 0 0 1 .5 34V6A5.5 5.5 0 0 1 6 .5Z"
        fill="none"
        stroke="#000"
        strokeOpacity="0.12"
      />
      {/* contato dourado */}
      <rect x="8.5" y="6" width="15" height="12" rx="2.4" fill={`url(#g${id})`} stroke="#000" strokeOpacity="0.15" strokeWidth="0.5" />
      <path d="M13.5 6v12M18.5 6v12M8.5 12h15" stroke="#9c7a24" strokeOpacity="0.55" strokeWidth="0.7" />
      {/* operadora */}
      <text
        x="16"
        y="33.4"
        textAnchor="middle"
        fill={s.ink}
        fontSize={wide ? 8.6 : 10}
        fontWeight="900"
        letterSpacing={wide ? 0 : 0.6}
        fontFamily="ui-sans-serif, system-ui, 'Segoe UI', Arial, sans-serif"
        {...(wide ? { textLength: 26, lengthAdjust: 'spacingAndGlyphs' } : {})}
      >
        {s.name}
      </text>
    </svg>
  );
}
