// V5: dias de parque como "Bonus Stage".
// Cor e silhueta genérica por parque (sem logos, marcas ou personagens), borda dupla
// dourada no cabeçalho e barra "atrações feitas X de Y" com os feitos locais.
import type { Cartao } from '../lib/game';
import { PARQUES, type ParqueId } from '../lib/parques';

const T = '#14183F';

/** Silhueta genérica por parque, no mesmo formato do banner do mundo (400×110). */
export function SilhuetaParque({ parque }: { parque: ParqueId }) {
  const p = PARQUES[parque];
  return (
    <svg viewBox="0 0 400 110" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Cenário do parque: ${p.nome}`}>
      <rect width="400" height="110" fill={p.fundo} />
      {/* raios dourados de "bônus" */}
      <g fill="#FDE68A" opacity="0.7">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <path key={i} d={`M200 120 L${i * 60 - 20} -10 L${i * 60 + 10} -10 Z`} />
        ))}
      </g>
      <g stroke={T} strokeWidth="2.5" strokeLinejoin="round">
        {parque === 'usj' && (
          <>
            {/* globo giratório genérico */}
            <rect x="170" y="88" width="60" height="12" fill={p.apoio} />
            <circle cx="200" cy="52" r="34" fill={p.cor} />
            <path d="M166 52 h68 M200 18 v68 M172 36 q28 10 56 0 M172 68 q28 -10 56 0" fill="none" stroke="#F8FAFC" strokeWidth="2.5" />
            <ellipse cx="200" cy="52" rx="44" ry="10" fill="none" stroke={p.apoio} strokeWidth="5" transform="rotate(-14 200 52)" />
          </>
        )}
        {parque === 'disneysea' && (
          <>
            {/* vulcão genérico com fumaça */}
            <path d="M110 100 L180 36 h40 L290 100 Z" fill={p.cor} />
            <path d="M180 36 h40 l-6 10 h-28 z" fill={p.apoio} />
            <path d="M196 28 q-10 -12 4 -18 q14 -6 10 -14" fill="none" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" />
            <path d="M0 100 Q50 88 100 100 T200 100 T300 100 T400 100 V110 H0 Z" fill="#2563EB" />
          </>
        )}
        {parque === 'disneyland' && (
          <>
            {/* castelo genérico de contos de fadas */}
            <rect x="150" y="56" width="100" height="44" fill={p.cor} />
            <rect x="186" y="36" width="28" height="64" fill={p.cor} />
            <path d="M184 36 L200 8 L216 36 Z" fill={p.apoio} />
            <rect x="140" y="46" width="20" height="54" fill={p.cor} />
            <path d="M138 46 L150 26 L162 46 Z" fill={p.apoio} />
            <rect x="240" y="46" width="20" height="54" fill={p.cor} />
            <path d="M238 46 L250 26 L262 46 Z" fill={p.apoio} />
            <path d="M190 100 v-16 q10 -12 20 0 v16" fill="#1E1B4B" />
          </>
        )}
        {parque === 'fujiq' && (
          <>
            {/* montanha-russa vermelha e branca */}
            <path d="M20 100 L60 24 L110 100 M90 100 L150 40 L200 100 M190 100 Q250 10 310 100 M300 100 L350 50 L390 100" fill="none" stroke={p.cor} strokeWidth="6" />
            <path d="M20 100 L60 24 L110 100 M90 100 L150 40 L200 100 M190 100 Q250 10 310 100 M300 100 L350 50 L390 100" fill="none" stroke={p.apoio} strokeWidth="2" strokeDasharray="6 6" />
            <path d="M60 24 v76 M150 40 v60 M250 34 v66 M350 50 v50" stroke={T} strokeWidth="2.5" opacity="0.6" />
          </>
        )}
        {parque === 'nagashima' && (
          <>
            {/* montanha-russa de madeira: treliça */}
            <path d="M10 100 Q90 10 170 70 T330 40 T400 70" fill="none" stroke={p.cor} strokeWidth="6" />
            {Array.from({ length: 13 }, (_, i) => 20 + i * 30).map((x) => (
              <path key={x} d={`M${x} 100 V${60 + ((x / 30) % 3) * 8} M${x} 100 L${x + 15} 70 M${x + 15} 100 L${x} 70`} stroke={p.cor} strokeWidth="2" opacity="0.7" fill="none" />
            ))}
            <rect x="0" y="100" width="400" height="10" fill={p.apoio} />
          </>
        )}
        {parque === 'yomiuriland' && (
          <>
            {/* roda-gigante */}
            <circle cx="200" cy="52" r="40" fill="none" stroke={p.cor} strokeWidth="4" />
            {Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4).map((a, i) => (
              <g key={i}>
                <path d={`M200 52 L${200 + 40 * Math.cos(a)} ${52 + 40 * Math.sin(a)}`} stroke={p.cor} strokeWidth="2" />
                <rect x={194 + 40 * Math.cos(a)} y={48 + 40 * Math.sin(a)} width="12" height="10" rx="3" fill={p.apoio} />
              </g>
            ))}
            <path d="M200 52 L176 104 M200 52 L224 104" stroke={T} strokeWidth="4" />
          </>
        )}
        {parque === 'outro' && <path d="M140 100 L200 30 L260 100 Z" fill={p.cor} />}
      </g>
      <rect width="400" height="110" fill="none" stroke={T} strokeWidth="2.5" />
    </svg>
  );
}

/** Barra "atrações feitas X de Y". Fechadas já ficam fora dos cartões. Sem atrações, conta os itens do dia. */
export function ProgressoParque({ cartoes, feitos }: { cartoes: Cartao[]; feitos: Record<string, number> }) {
  const atracoes = cartoes.filter((c) => c.itens.some((i) => i.tipo === 'atracao'));
  const base = atracoes.length ? atracoes : cartoes;
  const total = base.length;
  if (!total) return null;
  const feitosN = base.filter((c) => feitos[c.chave]).length;
  const rotulo = atracoes.length ? 'atrações feitas' : 'itens feitos';
  return (
    <div className="parque-progresso">
      <span className="parque-progresso-texto">{rotulo} {feitosN} de {total}</span>
      <div className="parque-barra" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={feitosN} aria-label={`${rotulo}: ${feitosN} de ${total}`}>
        <span style={{ width: `${(feitosN / total) * 100}%` }} />
      </div>
    </div>
  );
}
