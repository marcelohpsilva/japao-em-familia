// Arte original em SVG: o Musubi, a moeda, as estrelas e os pratos.
// Musubi: um onigiri aventureiro recortado em papel. Roupa por contexto + expressão por cima.
// Prioridade de quem chama: alerta > feliz > roupa do contexto.
import { useId } from 'react';

type Pose = 'idle' | 'jump' | 'sleep';
/** Roupa por contexto. 'viagem' = mala e passaporte, antes do embarque. */
export type Roupa = 'padrao' | 'viagem' | 'parque' | 'inverno' | 'trem' | 'fome' | 'dormindo';
export type Expressao = 'neutra' | 'feliz' | 'alerta';

const N = '#262B57';
const CORPO = 'M60 13 C70 13 77 20 85 34 C96 53 104 69 103 84 C102 99 86 106 60 106 C34 106 18 99 17 84 C16 69 24 53 35 34 C43 20 50 13 60 13 Z';

export function Musubi({ pose = 'idle', size = 96, className, roupa = 'padrao', expressao = 'neutra', vivo = false }: {
  pose?: Pose;
  size?: number;
  className?: string;
  roupa?: Roupa;
  expressao?: Expressao;
  /** pisca e acompanha o dedo com os olhos (use em um só por tela) */
  vivo?: boolean;
}) {
  const id = useId().replace(/:/g, '');
  // A expressão manda na pose: feliz pula, dormindo fecha os olhos.
  const p: Pose = expressao === 'feliz' ? 'jump' : roupa === 'dormindo' && expressao === 'neutra' ? 'sleep' : pose;
  const olhosFechados = p !== 'idle' && expressao !== 'alerta';
  const mini = size <= 32;
  const traco = mini ? 6 : 3.4;
  const linha = { stroke: N, strokeWidth: 2.4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={`musubi ${vivo ? 'musubi-vivo' : ''} ${className ?? ''}`} role="img" aria-label="Musubi, o mascote" aria-hidden={mini ? true : undefined}>
      <defs>
        <clipPath id={`c${id}`}><path d={CORPO} /></clipPath>
      </defs>
      {p === 'jump' && !mini && (
        <g fill="#FFC42E">
          <path d="M13 26l3 6.5 7 .8-5 4.8 1.2 7L13 41.6 6.8 45.1 8 38.1 3 33.3l7-.8z" />
          <path d="M106 16l2.6 5.5 6 .7-4.4 4.1 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.1 6-.7z" />
        </g>
      )}
      {/* mochila */}
      {roupa !== 'dormindo' && roupa !== 'viagem' && (
        <g {...linha}>
          <rect x="82" y="56" width="26" height="36" rx="10" fill="#E2452B" />
          <path d="M92 72h13" stroke="#FFD0C2" />
        </g>
      )}
      {/* pezinhos */}
      <g fill={N}>
        <ellipse cx="45" cy="107" rx="9" ry="5.5" />
        <ellipse cx="75" cy="107" rx="9" ry="5.5" />
      </g>
      {/* braços de trás */}
      {p === 'jump' ? (
        <path d="M29 66 L14 45 M91 66 L107 45" stroke={N} strokeWidth="9" strokeLinecap="round" />
      ) : p === 'idle' ? (
        <path className="musubi-aceno" d="M95 70 L109 54" stroke={N} strokeWidth="9" strokeLinecap="round" />
      ) : null}
      <path d={CORPO} fill="#FFFEFA" stroke={N} strokeWidth={traco} strokeLinejoin="round" />
      <g clipPath={`url(#c${id})`}>
        {/* sombra do papel, grãos de arroz e alga */}
        <path d="M88 10 C116 50 110 112 60 108 L112 118 L118 20 Z" fill="#DDE3F2" opacity=".75" />
        {!mini && <path d="M47 24q2-3 5-2M66 22q3 0 4 3M33 52q0-3 3-4M86 50q2 2 2 4M29 72q-1 3 1 5" fill="none" stroke="#C9D1E6" strokeWidth="2.2" strokeLinecap="round" />}
        <path d="M36 82 q24 -6 48 0 l2 30 H34 Z" fill="#2F3566" />
        <path d="M36 82 q24 -6 48 0 l.5 5 q-24 -6 -49 0 Z" fill="#454C86" />
      </g>
      {/* bochechas */}
      <ellipse cx="38" cy="70" rx={roupa === 'inverno' ? 8 : 6.5} ry={roupa === 'inverno' ? 5 : 4} fill={roupa === 'inverno' ? '#FF7F94' : '#FFB0B8'} />
      <ellipse cx="82" cy="70" rx={roupa === 'inverno' ? 8 : 6.5} ry={roupa === 'inverno' ? 5 : 4} fill={roupa === 'inverno' ? '#FF7F94' : '#FFB0B8'} />
      {/* olhos */}
      {olhosFechados ? (
        <path d={p === 'sleep' ? 'M41 60q6 5 12 0M67 60q6 5 12 0' : 'M41 61q6-7 12 0M67 61q6-7 12 0'} stroke={N} strokeWidth="4" strokeLinecap="round" fill="none" />
      ) : (
        <g className="musubi-olhos">
          <g className="musubi-pupilas">
            <ellipse cx="47" cy="59" rx="6" ry="7.5" fill={N} />
            <ellipse cx="73" cy="59" rx="6" ry="7.5" fill={N} />
            <circle cx="49.5" cy="56" r="2.3" fill="#fff" />
            <circle cx="75.5" cy="56" r="2.3" fill="#fff" />
            {roupa === 'parque' && !mini && <path d="M44 62l1.2 2M70 62l1.2 2" stroke="#FFC42E" strokeWidth="2.2" strokeLinecap="round" />}
          </g>
        </g>
      )}
      {expressao === 'alerta' && <path d="M39 47 L53 50 M81 47 L67 50" stroke={N} strokeWidth="3.6" strokeLinecap="round" />}
      {/* boca */}
      {expressao === 'alerta' ? (
        <ellipse cx="60" cy="73" rx="4" ry="4.6" fill={N} />
      ) : expressao === 'feliz' || p === 'jump' ? (
        <path d="M51 68 q9 13 18 0 z" fill="#C9352B" stroke={N} strokeWidth="2.8" strokeLinejoin="round" />
      ) : p === 'sleep' ? (
        <ellipse cx="60" cy="72" rx="3" ry="2.2" fill={N} />
      ) : (
        <path d="M54 69 q6 6 12 0" stroke={N} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      )}
      {/* cabeça */}
      {roupa === 'parque' ? (
        <g {...linha}>
          <path d="M33 40 Q34 12 60 11 Q86 12 87 40 Q60 31 33 40 Z" fill="#E2452B" />
          <path d="M84 36 Q103 34 110 43 Q97 47 83 42 Z" fill="#C9352B" />
          <path d="M60 15l2.9 6 6.6.900-4.8 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6-4.8-4.6 6.6-.9z" fill="#FFC42E" strokeWidth="1.6" />
        </g>
      ) : roupa === 'trem' ? (
        <g {...linha}>
          <path d="M34 37 L37 18 Q60 8 83 18 L86 37 Z" fill="#2C6FC9" />
          <path d="M30 36 Q60 27 90 36 L89 44 Q60 35 31 44 Z" fill="#1F2A5E" />
          <circle cx="60" cy="22" r="4.5" fill="#FFC42E" strokeWidth="1.6" />
        </g>
      ) : roupa === 'dormindo' ? (
        <g {...linha}>
          <path d="M34 41 Q40 8 74 10 Q101 14 108 36 Q90 26 86 41 Z" fill="#7C9BEA" />
          <path d="M50 21 q8 -5 16 -4 M44 31 q14 -7 32 -5" stroke="#A9BFF5" fill="none" />
          <path d="M32 42 Q60 31 88 42" fill="none" stroke="#FFFFFF" strokeWidth="7" />
          <circle cx="109" cy="38" r="7.5" fill="#FFFFFF" />
        </g>
      ) : (
        <g {...linha}>
          <path d="M37 33 Q60 24 83 33 L86 41 Q60 31 34 41 Z" fill="#E2452B" />
          <path d="M84 36 l15 -8 l-3 11 Z M85 38 l13 6 l-10 4 Z" fill="#E2452B" />
          {!mini && <circle cx="60" cy="31.5" r="3.4" fill="#FFFFFF" strokeWidth="0" />}
        </g>
      )}
      {roupa === 'inverno' && (
        <g {...linha}>
          <path d="M20 80 Q60 92 100 80 L103 91 Q60 104 18 91 Z" fill="#E2452B" />
          {!mini && <path d="M36 85l-2 10M52 88l-1 10M69 88l1 10M85 85l3 10" stroke="#FFE1D6" strokeWidth="3.6" />}
          <path d="M28 92 l-5 20 h12 l2 -18 Z" fill="#E2452B" />
        </g>
      )}
      {roupa === 'trem' && p === 'idle' && (
        <g {...linha}>
          <path d="M109 56 V22" strokeWidth="3" />
          <path d="M109 20 L92 26 L109 34 Z" fill="#3FA968" />
        </g>
      )}
      {roupa === 'fome' && p === 'idle' && (
        <g {...linha}>
          <path d="M103 58 L116 24 M109 58 L118 32" stroke="#A9683C" strokeWidth="3.2" />
          <circle cx="113" cy="28" r="7" fill="#C9803F" />
          <path d="M108 25 q5 -4 10 0" fill="none" stroke="#6B3A20" strokeWidth="3" />
        </g>
      )}
      {roupa === 'viagem' && (
        <g {...linha}>
          <path d="M8 74 v-9 h13 v9" fill="none" strokeWidth="3.4" />
          <rect x="2" y="73" width="26" height="33" rx="6" fill="#FFC42E" />
          <path d="M9 80 v19 M21 80 v19" stroke="#C98E00" />
          <circle cx="8" cy="109" r="3" fill={N} strokeWidth="0" />
          <circle cx="22" cy="109" r="3" fill={N} strokeWidth="0" />
          {p === 'idle' && (
            <g transform="rotate(-10 108 44)">
              <rect x="99" y="33" width="18" height="23" rx="2.5" fill="#A32C3A" />
              <circle cx="108" cy="42" r="4" fill="none" stroke="#FFC42E" strokeWidth="1.8" />
              <path d="M104 50h8" stroke="#FFC42E" strokeWidth="1.8" />
            </g>
          )}
        </g>
      )}
      {expressao === 'alerta' && (
        <g>
          <circle cx="17" cy="24" r="14" fill="#FFC42E" />
          <path d="M17 15.5 v10" stroke={N} strokeWidth="4.6" strokeLinecap="round" />
          <circle cx="17" cy="32" r="2.7" fill={N} />
        </g>
      )}
      {p === 'sleep' && !mini && (
        <path className="musubi-zzz" d="M95 20h9l-9 9h9M108 6h7l-7 7h7" fill="none" stroke="#7C9BEA" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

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
