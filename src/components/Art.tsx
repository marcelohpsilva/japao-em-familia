// Arte original em SVG: a moeda, as estrelas e os pratos. O mascote mora em Musubi.tsx.

export function Moeda({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" className="moeda">
      <circle cx="16" cy="17.5" r="13.5" fill="#C98E00" />
      <circle cx="16" cy="15" r="13.5" fill="#FFC42E" />
      <circle cx="16" cy="15" r="9.5" fill="#FFDD7A" />
      <path d="M8.5 20 L14 10 h4 L23.5 20 Q16 23.5 8.5 20 Z" fill="#C98E00" />
      <path d="M14 10 h4 l2 3.7 -1.9-.7 -1.1 1.7 -1-1.6 -1 1.6 -1.1-1.7 -1.9.700 Z" fill="#fff" />
    </svg>
  );
}

export function Estrelas({ n, size = 18 }: { n: number; size?: number }) {
  return (
    <span className="estrelas" role="img" aria-label={`${n} de 3 estrelas`}>
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={i < n ? 'cheia' : ''}>
          <path d="m12 1.8 3.1 6.5 7.1.900-5.2 4.9 1.3 7.1L12 17.8l-6.3 3.4L7 14.1 1.8 9.2l7.1-.9z" fill="currentColor" />
        </svg>
      ))}
    </span>
  );
}

// ---------- Pratos da esteira ----------
const PRATO: React.ReactNode[] = [
  // takoyaki
  <g key="0"><path d="M14 62h72l-7 14H21z" fill="#E8C691" /><path d="M14 62h72l-2 4H16z" fill="#F7DFB5" />{[[30, 54], [50, 54], [70, 54], [40, 41], [60, 41]].map(([x, y]) => <g key={x + y}><circle cx={x} cy={y} r="11" fill="#C9803F" /><path d={`M${x - 9} ${y - 5}q9-8 18 0q-3 4-6 1q-3 4-6 0q-3 3-6-1z`} fill="#7A3F22" /><path d={`M${x - 5} ${y - 7}l3 4M${x + 1} ${y - 8}l2 5`} stroke="#8FCB6B" strokeWidth="2" strokeLinecap="round" /></g>)}</g>,
  // lámen
  <g key="1"><path d="M12 46h76c0 20-12 32-27 32H39C24 78 12 66 12 46z" fill="#E2452B" /><path d="M20 58q8 8 16 0t16 0 16 0 14 0" fill="none" stroke="#fff" strokeWidth="3.5" /><ellipse cx="50" cy="46" rx="38" ry="11" fill="#F6D9A0" /><path d="M24 46q8-7 16 0t16 0 16 0M28 51q8-6 14 0t14 0 12 0" fill="none" stroke="#E9B45E" strokeWidth="3" /><ellipse cx="36" cy="43" rx="10" ry="6" fill="#fff" /><circle cx="36" cy="43" r="4" fill="#FFB02E" /><rect x="58" y="24" width="14" height="22" rx="2" fill="#2F3566" transform="rotate(10 65 35)" /><path d="M46 40q5-5 10 0" stroke="#5BAA77" strokeWidth="4" fill="none" /></g>,
  // sushi
  <g key="2"><g><rect x="14" y="50" width="34" height="18" rx="9" fill="#fff" /><path d="M11 52q2-16 20-16t20 14q-6 6-20 6t-20-4z" fill="#FF8A66" /><path d="M20 40l6 13M30 37l5 16M40 39l4 12" stroke="#FFC0A8" strokeWidth="2.6" /></g><g><circle cx="69" cy="56" r="14" fill="#2F3566" /><circle cx="69" cy="54" r="11" fill="#fff" /><circle cx="69" cy="54" r="5" fill="#8FCB6B" /></g></g>,
  // gyoza
  <g key="3">{[[34, 58], [56, 50], [72, 62]].map(([x, y]) => <g key={x}><path d={`M${x - 20} ${y + 8}q2-24 21-24t19 24q-20 8-40 0z`} fill="#F3D9A6" /><path d={`M${x - 14} ${y + 9}q14 5 28 0l-2-5q-12 4-24 0z`} fill="#B9702F" /><path d={`M${x - 12} ${y - 6}l3 8M${x - 4} ${y - 12}l2 9M${x + 5} ${y - 12}l-1 9M${x + 13} ${y - 6}l-3 8`} stroke="#D9B678" strokeWidth="2.4" strokeLinecap="round" /></g>)}</g>,
  // onigiri
  <g key="4"><path d="M34 26q6-6 12 0l18 30q4 12-8 14H24q-12-2-8-14z" fill="#fff" /><path d="M28 52h24v18H28z" fill="#2F3566" /><path d="M66 36q5-5 10 0l14 24q3 9-6 11H60q-8-2-6-9z" fill="#F4F1EA" /><path d="M62 57h18v14H62z" fill="#2F3566" /></g>,
  // espetinho dango
  <g key="5"><path d="M10 70 90 34" stroke="#A9683C" strokeWidth="4" strokeLinecap="round" /><circle cx="32" cy="60" r="13" fill="#F8B6C8" /><circle cx="51" cy="51.5" r="13" fill="#fff" /><circle cx="70" cy="43" r="13" fill="#A9D08E" /><path d="M26 54q3-4 7-4M45 46q3-4 7-4M64 37q3-4 7-4" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity=".8" fill="none" /></g>,
  // okonomiyaki
  <g key="6"><ellipse cx="50" cy="58" rx="38" ry="17" fill="#A9612B" /><ellipse cx="50" cy="53" rx="38" ry="17" fill="#D9994A" /><ellipse cx="50" cy="51" rx="31" ry="12" fill="#7A3F22" /><path d="M24 48l10 9 10-14 10 16 10-15 8 10" fill="none" stroke="#FFF1D6" strokeWidth="3" strokeLinejoin="round" /><path d="M34 44l4 3M58 42l5 2M46 58l5 2" stroke="#8FCB6B" strokeWidth="3" strokeLinecap="round" /></g>,
  // tempura
  <g key="7">{[0, 1].map((i) => <g key={i} transform={`translate(${i * 24} ${i * 6}) rotate(-14 40 50)`}><path d="M16 60q-2-16 10-20t22-8q10 2 6 12T40 58t-24 2z" fill="#F0B04E" /><path d="M22 54q2-8 10-10M34 46q6-6 14-6" stroke="#FFD98A" strokeWidth="3" fill="none" strokeLinecap="round" /><path d="M52 34q8-12 16-8-4 4-2 8-8-2-12 4z" fill="#E2452B" /></g>)}</g>,
];
export function Prato({ i, size = 92 }: { i: number; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      {PRATO[((i % PRATO.length) + PRATO.length) % PRATO.length]}
    </svg>
  );
}
