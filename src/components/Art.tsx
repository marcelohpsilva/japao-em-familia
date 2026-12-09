// Arte original em SVG.
// Musubi: um onigiri aventureiro. V4: roupa por contexto + expressão por cima, em camadas
// sobre o mesmo corpo. Prioridade de quem chama: alerta > feliz > roupa do contexto.

type Pose = 'idle' | 'jump' | 'sleep';
/** Roupa por contexto. 'viagem' = mala e passaporte, antes do embarque. */
export type Roupa = 'padrao' | 'viagem' | 'parque' | 'inverno' | 'trem' | 'fome' | 'dormindo';
export type Expressao = 'neutra' | 'feliz' | 'alerta';

const N = '#14183F';

export function Musubi({
  pose = 'idle',
  size = 96,
  className,
  roupa = 'padrao',
  expressao = 'neutra',
}: {
  pose?: Pose;
  size?: number;
  className?: string;
  roupa?: Roupa;
  expressao?: Expressao;
}) {
  // A expressão manda na pose: feliz pula, dormindo fecha os olhos.
  const p: Pose = expressao === 'feliz' ? 'jump' : roupa === 'dormindo' && expressao === 'neutra' ? 'sleep' : pose;
  const olhosFechados = p !== 'idle' && expressao !== 'alerta';
  const olhosEstrela = roupa === 'parque' && expressao === 'neutra' && p === 'idle';
  const mini = size <= 32;
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="Musubi, o mascote"
      aria-hidden={mini ? true : undefined}
    >
      {p === 'jump' && (
        <g fill="#FFC72C" stroke={N} strokeWidth="2">
          <path d="M14 30l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z" />
          <path d="M104 22l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z" />
        </g>
      )}
      {/* mochila */}
      {roupa !== 'dormindo' && <rect x="78" y="58" width="24" height="34" rx="8" fill="#D62D20" stroke={N} strokeWidth="4" />}
      {/* braços */}
      {p === 'jump' ? (
        <>
          <path d="M30 64 L16 42" stroke={N} strokeWidth="8" strokeLinecap="round" />
          <path d="M90 64 L104 42" stroke={N} strokeWidth="8" strokeLinecap="round" />
        </>
      ) : p === 'idle' ? (
        <path d="M92 66 L106 52" stroke={N} strokeWidth="8" strokeLinecap="round" />
      ) : null}
      {/* corpo de onigiri */}
      <path
        d="M60 14 C70 14 78 22 86 36 C96 54 102 70 100 84 C98 98 84 104 60 104 C36 104 22 98 20 84 C18 70 24 54 34 36 C42 22 50 14 60 14 Z"
        fill="#FFFFFF"
        stroke={N}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      {/* cabeça: faixa vermelha (padrão) ou chapéu da roupa */}
      {roupa === 'parque' ? (
        <g stroke={N} strokeWidth="3" strokeLinejoin="round">
          <path d="M34 40 Q36 16 60 14 Q84 16 86 40 Z" fill="#D62D20" />
          <path d="M80 38 Q98 36 104 44 Q92 46 80 44 Z" fill="#D62D20" />
          <path d="M60 20l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="#FFC72C" strokeWidth="1.6" />
        </g>
      ) : roupa === 'trem' ? (
        <g stroke={N} strokeWidth="3" strokeLinejoin="round">
          <path d="M36 38 L40 20 Q60 12 80 20 L84 38 Z" fill="#1E3A8A" />
          <rect x="32" y="36" width="56" height="7" rx="3" fill="#0F172A" />
          <circle cx="60" cy="28" r="4" fill="#FFC72C" strokeWidth="1.6" />
        </g>
      ) : roupa === 'dormindo' ? (
        <g stroke={N} strokeWidth="3" strokeLinejoin="round">
          <path d="M36 40 Q44 12 74 14 Q96 18 104 36 Q84 30 84 40 Z" fill="#60A5FA" />
          <path d="M36 40 Q60 34 84 40" fill="none" stroke="#F8FAFC" strokeWidth="6" />
          <circle cx="104" cy="38" r="7" fill="#F8FAFC" />
        </g>
      ) : (
        <>
          <path d="M38 34 Q60 26 82 34 L84 41 Q60 33 36 41 Z" fill="#D62D20" stroke={N} strokeWidth="3" />
          <path d="M82 36 l12 -6 l-2 10 z" fill="#D62D20" stroke={N} strokeWidth="3" strokeLinejoin="round" />
        </>
      )}
      {/* nori */}
      <rect x="38" y="76" width="44" height="28" rx="4" fill={N} />
      {/* olhos */}
      {olhosEstrela ? (
        <g fill="#FFC72C" stroke={N} strokeWidth="1.8" strokeLinejoin="round">
          <path d="M49 50l2.2 4.6 5 .6-3.7 3.5.9 5-4.4-2.4-4.4 2.4.9-5-3.7-3.5 5-.6z" />
          <path d="M71 50l2.2 4.6 5 .6-3.7 3.5.9 5-4.4-2.4-4.4 2.4.9-5-3.7-3.5 5-.6z" />
        </g>
      ) : olhosFechados ? (
        <g stroke={N} strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M44 58 q5 -5 10 0" />
          <path d="M66 58 q5 -5 10 0" />
        </g>
      ) : (
        <g fill={N}>
          <ellipse cx="49" cy="57" rx="5" ry="6.5" />
          <ellipse cx="71" cy="57" rx="5" ry="6.5" />
          <circle cx="51" cy="54.5" r="1.8" fill="#fff" />
          <circle cx="73" cy="54.5" r="1.8" fill="#fff" />
        </g>
      )}
      {/* sobrancelhas de alerta */}
      {expressao === 'alerta' && (
        <g stroke={N} strokeWidth="3.5" strokeLinecap="round">
          <path d="M42 46 L55 49" />
          <path d="M78 46 L65 49" />
        </g>
      )}
      {/* bochechas (mais rosadas no frio) */}
      <ellipse cx="40" cy="66" rx={roupa === 'inverno' ? 8 : 6} ry={roupa === 'inverno' ? 5 : 3.5} fill={roupa === 'inverno' ? '#fb7185' : '#ff9aa2'} />
      <ellipse cx="80" cy="66" rx={roupa === 'inverno' ? 8 : 6} ry={roupa === 'inverno' ? 5 : 3.5} fill={roupa === 'inverno' ? '#fb7185' : '#ff9aa2'} />
      {/* boca */}
      {expressao === 'alerta' ? (
        <ellipse cx="60" cy="69" rx="4" ry="4.5" fill={N} />
      ) : expressao === 'feliz' ? (
        <path d="M52 64 q8 12 16 0 z" fill="#D62D20" stroke={N} strokeWidth="3" strokeLinejoin="round" />
      ) : p === 'sleep' ? (
        <ellipse cx="60" cy="68" rx="3" ry="2" fill={N} />
      ) : (
        <path d="M54 66 q6 6 12 0" stroke={N} strokeWidth="3.5" fill="none" strokeLinecap="round" />
      )}
      {/* cachecol listrado (inverno) */}
      {roupa === 'inverno' && (
        <g stroke={N} strokeWidth="3" strokeLinejoin="round">
          <path d="M24 76 Q60 86 96 76 L98 86 Q60 96 22 86 Z" fill="#DC2626" />
          <path d="M40 80 l-2 10 M56 83 l-1 10 M72 82 l1 10 M86 79 l2 9" stroke="#F8FAFC" strokeWidth="3" />
          <path d="M30 84 l-6 22 l10 0 l2 -20 Z" fill="#DC2626" />
        </g>
      )}
      {roupa === 'inverno' && !mini && (
        <g fill="#BFDBFE" stroke={N} strokeWidth="1.2">
          <path d="M12 20 l2 4 l4 0 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 0 z" />
          <path d="M106 8 l1.5 3 l3 0 l-2.3 2.2 l.8 3 l-3 -1.6 l-3 1.6 l.8 -3 l-2.3 -2.2 l3 0 z" />
        </g>
      )}
      {/* bandeirinha verde (trem) */}
      {roupa === 'trem' && p === 'idle' && (
        <g stroke={N} strokeWidth="2.5" strokeLinejoin="round">
          <path d="M106 52 V22" />
          <path d="M106 22 L120 27 L106 33 Z" fill="#16A34A" />
        </g>
      )}
      {/* mini Musubi com hashis (fome) */}
      {roupa === 'fome' && p === 'idle' && (
        <g stroke={N} strokeWidth="2.5" strokeLinejoin="round">
          <path d="M100 44 L118 26 M104 46 L120 32" strokeWidth="2.5" />
          <path d="M108 50 q4 -8 8 0 q2 6 -4 7 q-6 -1 -4 -7 z" fill="#FFFFFF" />
          <rect x="109" y="53" width="6" height="4" fill={N} stroke="none" />
        </g>
      )}
      {roupa === 'viagem' && (
        <g strokeLinejoin="round">
          {/* mala de rodinhas ao lado */}
          <path d="M8 70 v-8 h12 v8" fill="none" stroke={N} strokeWidth="3.5" />
          <rect x="2" y="70" width="24" height="32" rx="5" fill="#FFC72C" stroke={N} strokeWidth="3.5" />
          <path d="M8 76 v20 M20 76 v20" stroke={N} strokeWidth="2.5" />
          <circle cx="7" cy="106" r="3" fill={N} />
          <circle cx="21" cy="106" r="3" fill={N} />
          {/* passaporte na mão erguida */}
          {p === 'idle' && (
            <g transform="rotate(-12 106 44)">
              <rect x="98" y="34" width="16" height="20" rx="2" fill="#7a1f2b" stroke={N} strokeWidth="2.5" />
              <circle cx="106" cy="43" r="3.5" fill="none" stroke="#FFC72C" strokeWidth="1.8" />
            </g>
          )}
        </g>
      )}
      {/* "!" de alerta */}
      {expressao === 'alerta' && (
        <g>
          <circle cx="18" cy="24" r="14" fill="#FFC72C" stroke={N} strokeWidth="3" />
          <path d="M18 15 v11" stroke={N} strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="18" cy="32" r="2.6" fill={N} />
        </g>
      )}
      {p === 'sleep' && !mini && (
        <g fill="#1565A6" fontFamily="Baloo 2, sans-serif" fontWeight="800">
          <text x="92" y="24" fontSize="16">z</text>
          <text x="102" y="12" fontSize="12">z</text>
        </g>
      )}
    </svg>
  );
}

export function Moeda({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="#FFC72C" stroke="#14183F" strokeWidth="3" />
      <circle cx="16" cy="16" r="9.5" fill="none" stroke="#e0a400" strokeWidth="2" />
      <path d="M9 21 L14 12 L16 15 L18 12 L23 21 Z" fill="#fff" stroke="#14183F" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

export function Estrelas({ n, size = 18 }: { n: number; size?: number }) {
  return (
    <span className="estrelas" role="img" aria-label={`${n} de 3 estrelas`}>
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
          <path
            d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.1l1.5-7L2 9.3l7-.8z"
            fill={i < n ? '#FFC72C' : 'rgba(20,24,63,.15)'}
            stroke="#14183F"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}

/** Cena da contagem: trilha pontilhada, aviãozinho e o Fuji com sol nascendo. */
export function CenaContagem({ progresso }: { progresso: number }) {
  // progresso 0..1 = quanto do caminho já foi (aproxima conforme faltam menos dias)
  const p = Math.max(0, Math.min(1, progresso));
  const x = 18 + p * 200;
  const y = 120 - Math.sin(p * Math.PI) * 60 - p * 20;
  return (
    <svg viewBox="0 0 320 170" className="cena-contagem" role="img" aria-label="Avião a caminho do Monte Fuji">
      <defs>
        <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14183F" />
          <stop offset="0.75" stopColor="#1565A6" />
          <stop offset="1" stopColor="#ff8a3d" />
        </linearGradient>
      </defs>
      <rect width="320" height="170" fill="url(#ceu)" />
      {[[30, 20], [80, 40], [140, 18], [200, 34], [290, 22], [250, 52], [60, 70]].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={i % 2 ? 1.4 : 2} fill="#FFF6E5" opacity=".85" />
      ))}
      <circle className="sol" cx="262" cy="118" r="30" fill="#D62D20" />
      <path d="M200 170 L262 92 L324 170 Z" fill="#FFF6E5" stroke="#14183F" strokeWidth="4" strokeLinejoin="round" />
      <path d="M200 170 L262 92 L324 170 Z" fill="#7fa7d6" opacity=".55" />
      <path d="M244 114 L262 92 L280 114 L272 110 L262 118 L252 110 Z" fill="#FFF6E5" stroke="#14183F" strokeWidth="3" strokeLinejoin="round" />
      <path
        d="M18 120 Q118 30 248 100"
        fill="none"
        stroke="#FFF6E5"
        strokeWidth="3"
        strokeDasharray="2 9"
        strokeLinecap="round"
      />
      <g transform={`translate(${x} ${y}) rotate(-12)`}>
        <path d="M-14 0 L14 -2 Q20 0 14 2 Z" fill="#FFF6E5" stroke="#14183F" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M-2 -1 L-8 -12 L-2 -12 L6 -1 Z M-2 1 L-8 12 L-2 12 L6 1 Z" fill="#D62D20" stroke="#14183F" strokeWidth="2" strokeLinejoin="round" />
        <path d="M-14 0 L-18 -7 L-12 -1 Z" fill="#D62D20" stroke="#14183F" strokeWidth="2" />
      </g>
    </svg>
  );
}

// ---------- V2: banner panorâmico do mundo ----------
// Ilustração em camadas (fundo → frente), viewBox 0 0 400 110, traço 2,5.
// Tudo genérico: avião sem pintura, nuvens sem rosto, torre e castelo em silhueta.
// As classes .flutua e .balanca animam só com o banner visível (ver styles.css).

const TRACO = '#14183F';

function NuvemPixel({ x, y, s = 1, cor = '#FFFFFF' }: { x: number; y: number; s?: number; cor?: string }) {
  // nuvem "pixelada": degraus retos, sem rosto
  const d = 'M0 12 h6 v-6 h6 v-6 h18 v6 h6 v6 h6 v6 h-42 z';
  return <path d={d} transform={`translate(${x} ${y}) scale(${s})`} fill={cor} stroke={TRACO} strokeWidth={2.5 / s} strokeLinejoin="round" />;
}

function Estrelinhas({ pontos, cor = '#F8FAFC' }: { pontos: [number, number][]; cor?: string }) {
  return (
    <g fill={cor}>
      {pontos.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={i % 3 ? 1.2 : 1.8} opacity={i % 2 ? 0.7 : 0.95} />
      ))}
    </g>
  );
}

function BannerVoo() {
  return (
    <>
      <rect width="400" height="110" fill="#0F172A" />
      <rect y="70" width="400" height="40" fill="#1E3A8A" opacity="0.7" />
      <Estrelinhas pontos={[[20, 14], [60, 30], [96, 10], [150, 22], [210, 12], [250, 34], [300, 16], [350, 28], [380, 10], [120, 48], [330, 52]]} />
      <g className="flutua">
        <NuvemPixel x={30} y={64} s={1.1} cor="#E0F2FE" />
        <NuvemPixel x={290} y={70} s={0.9} cor="#BAE6FD" />
      </g>
      {/* trilha pontilhada YVR → ICN → Japão */}
      <path d="M14 92 Q140 20 260 52 T392 30" fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="2 8" strokeLinecap="round" />
      {[[14, 92], [196, 40], [392, 30]].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="4.5" fill="#FACC15" stroke={TRACO} strokeWidth="2" />
      ))}
      {/* avião genérico, sem pintura nem logotipo */}
      <g className="flutua"><g transform="translate(270 50) rotate(-10)">
        <path d="M-22 0 L20 -3 Q30 0 20 3 Z" fill="#F8FAFC" stroke={TRACO} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M-2 -2 L-12 -18 L-4 -18 L10 -2 Z M-2 2 L-12 18 L-4 18 L10 2 Z" fill="#CBD5E1" stroke={TRACO} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M-22 0 L-28 -10 L-18 -2 Z" fill="#CBD5E1" stroke={TRACO} strokeWidth="2.5" strokeLinejoin="round" />
      </g></g>
    </>
  );
}

function Lanterna({ x, y, cor }: { x: number; y: number; cor: string }) {
  return (
    <g className="balanca" style={{ transformOrigin: `${x}px ${y - 8}px` }}>
      <path d={`M${x} ${y - 10} v4`} stroke={TRACO} strokeWidth="2.5" />
      <rect x={x - 8} y={y - 6} width="16" height="22" rx="7" fill={cor} stroke={TRACO} strokeWidth="2.5" />
      <path d={`M${x - 8} ${y + 1} h16 M${x - 8} ${y + 9} h16`} stroke={TRACO} strokeWidth="1.5" opacity="0.6" />
      <rect x={x - 5} y={y - 8} width="10" height="3" fill={TRACO} />
      <rect x={x - 5} y={y + 15} width="10" height="3" fill={TRACO} />
    </g>
  );
}

function BannerOsaka() {
  return (
    <>
      <rect width="400" height="110" fill="#FECACA" />
      <rect y="55" width="400" height="55" fill="#FEF3C7" />
      <circle cx="330" cy="30" r="16" fill="#FACC15" stroke={TRACO} strokeWidth="2.5" />
      <g className="flutua"><NuvemPixel x={60} y={14} s={0.9} /><NuvemPixel x={250} y={22} s={0.7} /></g>
      {/* castelo de Osaka (silhueta genérica), ao fundo */}
      <g fill="#F8FAFC" stroke={TRACO} strokeWidth="2.5" strokeLinejoin="round">
        <path d="M150 92 h80 v-14 h-80 z" fill="#94A3B8" />
        <path d="M160 78 h60 v-12 h-60 z" />
        <path d="M150 66 L190 52 L230 66 z" fill="#15803D" />
        <path d="M168 52 h44 v-10 h-44 z" />
        <path d="M160 42 L190 30 L220 42 z" fill="#15803D" />
        <path d="M178 30 h24 v-8 h-24 z" />
        <path d="M172 22 L190 12 L208 22 z" fill="#15803D" />
        <path d="M186 12 l4 -6 l4 6" fill="#FACC15" />
      </g>
      {/* letreiros geométricos de Dotonbori (sem marcas) */}
      <g stroke={TRACO} strokeWidth="2.5" strokeLinejoin="round">
        <rect x="20" y="40" width="26" height="56" fill="#DC2626" />
        <rect x="26" y="48" width="14" height="8" fill="#FACC15" />
        <rect x="26" y="62" width="14" height="8" fill="#F8FAFC" />
        <rect x="26" y="76" width="14" height="8" fill="#FACC15" />
        <rect x="54" y="58" width="40" height="38" fill="#FACC15" />
        <circle cx="74" cy="77" r="10" fill="#DC2626" />
        <rect x="300" y="50" width="34" height="46" fill="#F43F5E" />
        <path d="M306 60 h22 M306 70 h22 M306 80 h22" stroke="#F8FAFC" strokeWidth="3" />
        <rect x="342" y="34" width="22" height="62" fill="#2563EB" />
        <rect x="346" y="40" width="14" height="14" fill="#FACC15" />
      </g>
      {/* rio e corda das lanternas */}
      <rect y="96" width="400" height="14" fill="#1E3A8A" stroke={TRACO} strokeWidth="2.5" />
      <path d="M100 18 Q150 34 200 18 T300 18" fill="none" stroke={TRACO} strokeWidth="2" />
      <Lanterna x={118} y={34} cor="#DC2626" />
      <Lanterna x={160} y={36} cor="#F8FAFC" />
      <Lanterna x={240} y={34} cor="#DC2626" />
      <Lanterna x={282} y={30} cor="#FACC15" />
    </>
  );
}

function BannerFuji() {
  return (
    <>
      <rect width="400" height="110" fill="#BFDBFE" />
      <circle cx="300" cy="44" r="20" fill="#DC2626" stroke={TRACO} strokeWidth="2.5" />
      <g className="flutua"><NuvemPixel x={40} y={18} s={0.8} /><NuvemPixel x={330} y={12} s={0.6} /></g>
      {/* Monte Fuji nevado */}
      <path d="M90 96 L200 18 L310 96 Z" fill="#2563EB" stroke={TRACO} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M170 40 L200 18 L230 40 L218 36 L208 44 L200 36 L192 44 L182 36 Z" fill="#F8FAFC" stroke={TRACO} strokeWidth="2.5" strokeLinejoin="round" />
      {/* vapor do onsen */}
      <g className="flutua" fill="none" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" opacity="0.9">
        <path d="M44 80 q-6 -8 0 -16 q6 -8 0 -16" />
        <path d="M58 82 q-6 -8 0 -16 q6 -8 0 -16" />
      </g>
      <rect x="30" y="82" width="40" height="10" rx="4" fill="#94A3B8" stroke={TRACO} strokeWidth="2.5" />
      {/* ondas no estilo das gravuras antigas (domínio público) */}
      <path
        d="M0 98 Q20 80 40 94 Q50 84 62 92 Q84 76 104 96 Q126 82 146 96 Q170 80 190 96 Q214 82 234 96 Q258 78 280 96 Q300 84 318 94 Q340 78 360 96 Q380 84 400 94 V110 H0 Z"
        fill="#1E3A8A" stroke={TRACO} strokeWidth="2.5" strokeLinejoin="round"
      />
      <path d="M62 92 q-4 -4 -10 -2 M146 96 q-4 -4 -10 -2 M234 96 q-4 -4 -10 -2 M318 94 q-4 -4 -10 -2" fill="none" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" />
    </>
  );
}

function BannerToquio() {
  return (
    <>
      <rect width="400" height="110" fill="#C7D2FE" />
      <g className="flutua"><NuvemPixel x={20} y={14} s={0.7} cor="#FDF2F8" /><NuvemPixel x={200} y={8} s={0.6} cor="#FDF2F8" /></g>
      {/* partículas de luz coloridas */}
      <g className="flutua">
        {[[60, 40, '#F43F5E'], [110, 28, '#38BDF8'], [170, 46, '#FACC15'], [240, 30, '#F43F5E'], [360, 40, '#38BDF8'], [380, 20, '#FACC15']].map(([cx, cy, cor], i) => (
          <circle key={i} cx={cx as number} cy={cy as number} r="3" fill={cor as string} stroke={TRACO} strokeWidth="1.2" />
        ))}
      </g>
      {/* torre de treliça (silhueta genérica) */}
      <g stroke={TRACO} strokeWidth="2.5" strokeLinejoin="round">
        <path d="M300 92 L318 14 L336 92 Z" fill="#F43F5E" />
        <path d="M306 66 h24 M310 46 h16 M313 30 h10" stroke="#F8FAFC" strokeWidth="3" />
        <rect x="306" y="52" width="24" height="6" fill="#F8FAFC" />
        <path d="M318 14 v-8" />
      </g>
      {/* prédios */}
      <g stroke={TRACO} strokeWidth="2.5" fill="#1E3A8A">
        <rect x="20" y="50" width="30" height="46" />
        <rect x="56" y="36" width="24" height="60" fill="#312E81" />
        <rect x="200" y="44" width="34" height="52" fill="#312E81" />
        <rect x="350" y="56" width="40" height="40" />
      </g>
      <g fill="#FACC15">
        {[[26, 58], [38, 58], [26, 72], [38, 72], [62, 46], [70, 60], [62, 74], [208, 52], [222, 52], [208, 68], [222, 68], [358, 64], [374, 64]].map(([x, y], i) => (
          <rect key={i} x={x} y={y} width="6" height="6" />
        ))}
      </g>
      {/* ponte com trem elevado */}
      <rect x="0" y="80" width="400" height="6" fill="#94A3B8" stroke={TRACO} strokeWidth="2.5" />
      {[30, 130, 230, 330].map((x) => (
        <rect key={x} x={x} y="86" width="8" height="12" fill="#94A3B8" stroke={TRACO} strokeWidth="2" />
      ))}
      <g className="flutua">
        <rect x="96" y="66" width="92" height="14" rx="5" fill="#F8FAFC" stroke={TRACO} strokeWidth="2.5" />
        <path d="M96 76 h92" stroke="#15803D" strokeWidth="3" />
        {[104, 122, 140, 158].map((x) => (
          <rect key={x} x={x} y="69" width="12" height="5" fill="#38BDF8" />
        ))}
      </g>
      {/* faixas do cruzamento */}
      <rect y="98" width="400" height="12" fill="#334155" />
      <g fill="#F8FAFC">
        {Array.from({ length: 20 }, (_, i) => (
          <rect key={i} x={6 + i * 20} y="100" width="10" height="8" />
        ))}
      </g>
    </>
  );
}

export function MundoBanner({ mundo, className }: { mundo: 'voo' | 'osaka' | 'fuji' | 'toquio'; tipoDia?: string; className?: string }) {
  const nome = { voo: 'céu estrelado com avião', osaka: 'castelo e lanternas de Osaka', fuji: 'Monte Fuji e ondas', toquio: 'torre e cruzamento de Tóquio' }[mundo];
  return (
    <svg viewBox="0 0 400 110" className={className} preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Cenário: ${nome}`}>
      {mundo === 'voo' && <BannerVoo />}
      {mundo === 'osaka' && <BannerOsaka />}
      {mundo === 'fuji' && <BannerFuji />}
      {mundo === 'toquio' && <BannerToquio />}
      <rect width="400" height="110" fill="none" stroke={TRACO} strokeWidth="2.5" />
    </svg>
  );
}
