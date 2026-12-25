import { useId } from 'react'
import { CONTORNO_CORACAO, VASOS } from '../lib/vasos'

/** Desenhos decorativos: leitores de tela ignoram, porque a informação está sempre em texto. */
const decorativo = { 'aria-hidden': true, focusable: false } as const

/** Degradês de vidro usados por todas as ilustrações. Cada desenho tem os próprios ids. */
function Vidro({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-corpo`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#d9fbe6" stopOpacity="0.9" />
        <stop offset="0.35" stopColor="#8fd9e6" stopOpacity="0.75" />
        <stop offset="1" stopColor="#1f6fc0" stopOpacity="0.85" />
      </linearGradient>
      <linearGradient id={`${id}-borda`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.5" stopColor="#5fb4ea" />
        <stop offset="1" stopColor="#0d4f9c" />
      </linearGradient>
      <linearGradient id={`${id}-liquido`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5df08a" />
        <stop offset="0.55" stopColor="#1fa7b5" />
        <stop offset="1" stopColor="#0a4a94" />
      </linearGradient>
      <radialGradient id={`${id}-sombra`}>
        <stop offset="0" stopColor="#0d4f9c" stopOpacity="0.4" />
        <stop offset="1" stopColor="#0d4f9c" stopOpacity="0" />
      </radialGradient>
    </defs>
  )
}

export function Coracao() {
  const id = useId()
  return (
    <svg className="ilustracao" viewBox="0 0 320 340" {...decorativo}>
      <Vidro id={id} />
      <defs>
        <clipPath id={`${id}-recorte`}><path d={CONTORNO_CORACAO} /></clipPath>
        <linearGradient id={`${id}-vasos`} gradientUnits="userSpaceOnUse" x1="0" y1="60" x2="0" y2="270">
          <stop offset="0" stopColor="#22b866" />
          <stop offset="0.4" stopColor="#12879f" />
          <stop offset="1" stopColor="#063a7c" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="312" rx="110" ry="20" fill={`url(#${id}-sombra)`} />
      <path d={CONTORNO_CORACAO} fill={`url(#${id}-corpo)`} />
      <g clipPath={`url(#${id}-recorte)`} fill="none" stroke={`url(#${id}-vasos)`} strokeLinecap="round">
        {VASOS.map((v) => <path key={v.largura} d={v.d} strokeWidth={v.largura} />)}
      </g>
      <path d={CONTORNO_CORACAO} fill="none" stroke={`url(#${id}-borda)`} strokeWidth="7" />
      <path d={CONTORNO_CORACAO} fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="2" transform="translate(9.6 9) scale(0.94)" />
      <path d="M50 122C46 88 64 62 94 58" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="9" strokeLinecap="round" />
      <path d="M272 116C270 96 262 82 250 73" fill="none" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}

const GOTA = 'M100 14C122 52 158 84 158 124A58 58 0 0 1 42 124C42 84 78 52 100 14Z'

export function Gota() {
  const id = useId()
  return (
    <svg className="ilustracao" viewBox="0 0 200 210" {...decorativo}>
      <Vidro id={id} />
      <clipPath id={`${id}-recorte`}><path d={GOTA} /></clipPath>
      <ellipse cx="100" cy="194" rx="62" ry="12" fill={`url(#${id}-sombra)`} />
      <path d={GOTA} fill={`url(#${id}-corpo)`} />
      <g clipPath={`url(#${id}-recorte)`}>
        <path d="M30 112C58 96 78 122 104 110S146 100 170 110V200H30Z" fill={`url(#${id}-liquido)`} fillOpacity="0.85" />
        <g fill="#ffffff" fillOpacity="0.28" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.5">
          <circle cx="82" cy="142" r="11" />
          <circle cx="116" cy="154" r="8" />
          <circle cx="124" cy="128" r="6" />
          <circle cx="98" cy="166" r="5" />
        </g>
      </g>
      <path d={GOTA} fill="none" stroke={`url(#${id}-borda)`} strokeWidth="5" strokeLinejoin="round" />
      <path d="M56 126C56 104 70 86 82 70" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}

export function Balanca() {
  const id = useId()
  return (
    <svg className="ilustracao" viewBox="0 0 200 210" {...decorativo}>
      <Vidro id={id} />
      <ellipse cx="100" cy="194" rx="80" ry="12" fill={`url(#${id}-sombra)`} />
      <rect x="22" y="32" width="156" height="152" rx="36" fill={`url(#${id}-liquido)`} fillOpacity="0.8" />
      <rect x="22" y="24" width="156" height="150" rx="36" fill={`url(#${id}-corpo)`} stroke={`url(#${id}-borda)`} strokeWidth="5" />
      <path d="M58 92A42 42 0 0 1 142 92Q142 100 134 100H66Q58 100 58 92Z" fill="#f4fbff" fillOpacity="0.9" stroke="#0d4f9c" strokeOpacity="0.5" strokeWidth="2" />
      <g stroke="#0a4a94" strokeWidth="3" strokeLinecap="round">
        <path d="M69 86L75 87M79 67L84 72M100 59V66M121 67L116 72M131 86L125 87" />
        <path d="M100 92L113 74" stroke="#14995a" strokeWidth="5" />
      </g>
      <circle cx="100" cy="92" r="5" fill="#0a4a94" />
      <path d="M36 84V62Q36 38 60 38" fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}

export function Relogio() {
  const id = useId()
  return (
    <svg className="ilustracao" viewBox="0 0 200 210" {...decorativo}>
      <Vidro id={id} />
      <g fill={`url(#${id}-liquido)`} fillOpacity="0.85" stroke={`url(#${id}-borda)`} strokeWidth="4">
        <path d="M68 58L76 8H124L132 58Z" strokeLinejoin="round" />
        <path d="M68 152L76 202H124L132 152Z" strokeLinejoin="round" />
      </g>
      <rect x="146" y="88" width="12" height="30" rx="5" fill="#8fd9e6" />
      <rect x="48" y="50" width="104" height="110" rx="32" fill={`url(#${id}-corpo)`} stroke={`url(#${id}-borda)`} strokeWidth="5" />
      <rect x="59" y="61" width="82" height="88" rx="23" fill="#06305f" fillOpacity="0.88" />
      <path d="M68 107H82L89 90L101 124L109 107H132" fill="none" stroke="#63ff8b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M58 92V82Q58 60 78 59" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function Alvo() {
  const id = useId()
  return (
    <svg className="ilustracao" viewBox="0 0 320 340" {...decorativo}>
      <Vidro id={id} />
      <ellipse cx="160" cy="316" rx="110" ry="16" fill={`url(#${id}-sombra)`} />
      <circle cx="160" cy="172" r="130" fill={`url(#${id}-corpo)`} stroke={`url(#${id}-borda)`} strokeWidth="7" />
      <circle cx="160" cy="172" r="90" fill={`url(#${id}-liquido)`} fillOpacity="0.5" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="4" />
      <circle cx="160" cy="172" r="50" fill="#f4fbff" fillOpacity="0.9" stroke={`url(#${id}-borda)`} strokeWidth="4" />
      <path d="M138 173L154 189L184 157" fill="none" stroke="#0a4a94" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M52 140C62 98 94 68 134 60" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="9" strokeLinecap="round" />
    </svg>
  )
}

export function Marca() {
  return (
    <svg className="marca-simbolo" viewBox="0 0 32 30" {...decorativo}>
      <path d="M16 29C6 21 1 16 1 9.500C1 4.500 4.500 1 9 1C12 1 14.500 2.500 16 5C17.500 2.500 20 1 23 1C27.500 1 31 4.500 31 9.500C31 16 26 21 16 29Z" fill="currentColor" />
      <path d="M6 14H11L14 8L18 20L21 14H26" fill="none" stroke="var(--menta)" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Seta() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...decorativo}>
      <path d="M6 18L18 6M8 6H18V16" />
    </svg>
  )
}
