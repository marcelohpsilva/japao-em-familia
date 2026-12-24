// O Musubi: um filhote de poodle branco, em papel recortado, vestido com coisas do Japão.
// Quem chama escolhe a roupa pelo contexto e a expressão por cima dela (alerta > feliz > roupa).
// Ele está sempre se mexendo (styles.css, "O Musubi"). Só para fora da tela ou com "reduzir movimento".
import { useEffect, useId, useRef } from 'react';

type Pose = 'idle' | 'jump' | 'sleep';
/** Roupa por contexto. 'viagem' = mala e passaporte, antes do embarque. */
export type Roupa = 'padrao' | 'viagem' | 'parque' | 'inverno' | 'trem' | 'fome' | 'dormindo';
export type Expressao = 'neutra' | 'feliz' | 'alerta';

const N = '#262B57';
const PELO = '#FFFEFA';
const PELO_ORELHA = '#EDF0FA';
const CACHO = '#C3CCE4';
const ROSA = '#FF9DAE';

const n1 = (v: number) => Math.round(v * 10) / 10;

/** Pelo de poodle: um contorno de cachinhos em volta de uma elipse. */
function cachos(cx: number, cy: number, rx: number, ry: number, n: number, giro = 0, gordo = 0.6, inclina = 0) {
  const c = Math.cos(inclina);
  const s = Math.sin(inclina);
  const p = Array.from({ length: n }, (_, i) => {
    const a = giro + (i / n) * Math.PI * 2;
    const x = rx * Math.cos(a);
    const y = ry * Math.sin(a);
    return [cx + x * c - y * s, cy + x * s + y * c];
  });
  return `${p.map(([x, y], i) => {
    const [u, v] = p[(i + 1) % n];
    const r = n1(Math.hypot(u - x, v - y) * gordo);
    return `${i ? '' : `M${n1(x)} ${n1(y)}`}A${r} ${r} 0 0 1 ${n1(u)} ${n1(v)}`;
  }).join('')}Z`;
}

const CABECA = cachos(60, 48, 27.5, 23.5, 13, 0.24, 0.62);
const TUFO = cachos(60, 22.5, 17.5, 11.5, 8, 0.2, 0.57);
const ORELHA_E = cachos(28, 54, 9, 15.5, 9, 0.3, 0.6, 0.14);
const ORELHA_D = cachos(92, 54, 9, 15.5, 9, 0.5, 0.6, -0.14);
const RABO = cachos(18, 85, 7.4, 7.4, 7, 0.3, 0.58);
const PE_E = cachos(47, 107, 8.6, 4.6, 8, 0, 0.6);
const PE_D = cachos(73, 107, 8.6, 4.6, 8, 0, 0.6);
const TRONCO = 'M46 68 C40 78 37 91 35.5 104 Q60 111 84.5 104 C83 91 80 78 74 68 Z';
const PEITO = cachos(60, 88, 21, 18, 13, 0.2, 0.62);

/** Pelo com contorno por fora: as emendas entre os tufos somem. */
function Pelo({ d, cor = PELO, t = 3 }: { d: string; cor?: string; t?: number }) {
  return (
    <>
      <path d={d} fill={cor} stroke={N} strokeWidth={t * 2} strokeLinejoin="round" />
      <path d={d} fill={cor} />
    </>
  );
}

/** Braço com manga e patinha. De frente, a patinha mostra as almofadas. */
function Braco({ de, ate, manga, almofada = false }: { de: [number, number]; ate: [number, number]; manga: string; almofada?: boolean }) {
  const [x, y] = ate;
  const d = `M${de[0]} ${de[1]}L${n1(de[0] + (x - de[0]) * 0.72)} ${n1(de[1] + (y - de[1]) * 0.72)}`;
  return (
    <>
      <path d={d} stroke={N} strokeWidth="16.4" strokeLinecap="round" />
      <path d={d} stroke={manga} strokeWidth="11.4" strokeLinecap="round" />
      <Pelo d={cachos(x, y, 5.6, 5.6, 7, 0.5, 0.6)} t={2.6} />
      {almofada && (
        <g fill={ROSA}>
          <ellipse cx={x} cy={y + 1.6} rx="2.7" ry="2.1" />
          <circle cx={x - 3.2} cy={y - 1.8} r="1.15" />
          <circle cx={x} cy={y - 3.2} r="1.15" />
          <circle cx={x + 3.2} cy={y - 1.8} r="1.15" />
        </g>
      )}
    </>
  );
}

const linha = { stroke: N, strokeWidth: 2.4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const MANGA: Record<Roupa, string> = {
  padrao: '#2F5FC4', viagem: PELO, parque: '#D93A2B', inverno: '#3B3F86', trem: '#24346F', fome: '#2F5FC4', dormindo: '#DCE7FF',
};

/** Gola de quimono. O lado esquerdo de quem veste passa por cima, como manda o costume. */
function Gola({ cor, borda = N }: { cor: string; borda?: string }) {
  return (
    <g strokeLinecap="butt" fill="none">
      <path d="M48 69 L66 93" stroke={borda} strokeWidth="9.6" />
      <path d="M48 69 L66 93" stroke={cor} strokeWidth="5.6" />
      <path d="M72.5 69 L52 101" stroke={borda} strokeWidth="9.6" />
      <path d="M72.5 69 L52 101" stroke={cor} strokeWidth="5.6" />
    </g>
  );
}

function Corpo({ roupa, id }: { roupa: Roupa; id: string }) {
  if (roupa === 'viagem') {
    return (
      <>
        <Pelo d={PEITO} />
        <path d="M46 92q3 3 6 0M66 98q3 3 6 0M52 101q2.5 2.5 5 0" fill="none" stroke={CACHO} strokeWidth="2.2" strokeLinecap="round" />
      </>
    );
  }
  return (
    <>
      <path d={TRONCO} fill={roupa === 'parque' ? '#2B3069' : MANGA[roupa]} stroke={N} strokeWidth="5.6" strokeLinejoin="round" />
      <g clipPath={`url(#t${id})`}>
        {roupa === 'parque' ? (
          <>
            {/* armadura de samurai: placas presas por cordões */}
            <path d="M30 84h60M30 93h60M30 102h60" stroke="#FFC42E" strokeWidth="2.4" />
            <path d="M36 88.5h48M36 97.5h48" stroke="#E2452B" strokeWidth="3.6" strokeDasharray="3.4 3" />
            <path d="M44 68 Q60 84 76 68 L80 74 Q60 90 40 74 Z" fill="#D93A2B" stroke={N} strokeWidth="2" />
          </>
        ) : roupa === 'trem' ? (
          <>
            <path d="M50 66 L60 82 L70 66 Z" fill="#FFFEFA" />
            <path d="M57.5 76h5l2 14-4.5 5-4.5-5z" fill="#D93A2B" />
            <path d="M48 68 L60 92 M72 68 L60 92 V108" stroke={N} strokeWidth="2.4" fill="none" />
            <g fill="#FFC42E"><circle cx="51" cy="93" r="2" /><circle cx="51" cy="101" r="2" /><circle cx="69" cy="93" r="2" /><circle cx="69" cy="101" r="2" /></g>
          </>
        ) : (
          <>
            {roupa === 'dormindo' && <path d="M41 60v50M49 60v50M57 60v50M65 60v50M73 60v50M81 60v50" stroke="#7C9BEA" strokeWidth="2.4" />}
            {roupa === 'inverno' && <path d="M43 86h5M45.5 83.5v5M74 88h5M76.5 85.5v5M42 99h5M44.5 96.5v5M71 100h5M73.5 97.5v5" stroke="#C9D3F5" strokeWidth="1.8" />}
            <path d="M52 66 L60 82 L68 66 Z" fill={PELO} />
            <Gola cor={roupa === 'inverno' ? '#1D2247' : roupa === 'dormindo' ? '#FFFFFF' : '#FFFEFA'} />
            {(roupa === 'padrao' || roupa === 'fome') && <path d="M30 95.5 Q60 102 90 95.5" fill="none" stroke="#FFFEFA" strokeWidth="2.6" />}
            {roupa === 'dormindo' && <path d="M30 92 Q60 99 90 92 V100 Q60 107 30 100 Z" fill="#2B3069" />}
          </>
        )}
      </g>
      <path d={TRONCO} fill="none" stroke={N} strokeWidth="2.8" strokeLinejoin="round" />
    </>
  );
}

/** Um risco de karakusa: a estampa verde dos panos de viagem. */
const karakusa = (x: number, y: number, r: number) => `M${x} ${y}q${r} ${-r * 1.5} ${r * 1.9} ${r * 0.1}q0 ${r} ${-r * 0.9} ${r * 0.6}`;

function Chapeu({ roupa }: { roupa: Roupa }) {
  switch (roupa) {
    case 'parque': // kabuto: capacete de samurai, com os chifres dourados
      return (
        <g {...linha}>
          <path d="M31 30 L13 45 Q17 54 27 52 L39 38 Z M89 30 L107 45 Q103 54 93 52 L81 38 Z" fill="#B52F24" />
          <path d="M23 38l8 8M97 38l-8 8" stroke="#FFC42E" />
          <path d="M31 37 C30 15 46 8.5 60 8.5 C74 8.5 90 15 89 37 Q60 27 31 37 Z" fill="#D93A2B" />
          <path d="M47 11.5 Q41 20 41 31M73 11.5 Q79 20 79 31M60 9 V28" stroke="#8E241C" fill="none" strokeWidth="2" />
          <path d="M28 38 Q60 25 92 38 L93 44 Q60 32 27 44 Z" fill="#2B3069" />
          <path d="M57 31.5 C45 27.5 38.5 17 40.5 4 C32 14 34 32 55 38 Z M63 31.5 C75 27.5 81.5 17 79.5 4 C88 14 86 32 65 38 Z" fill="#FFC42E" />
          <circle cx="60" cy="32" r="5.4" fill="#FFC42E" />
          <circle cx="60" cy="32" r="2" fill="#D93A2B" strokeWidth="0" />
        </g>
      );
    case 'trem': // quepe de chefe de estação
      return (
        <g {...linha}>
          <path d="M33 33 L31 17 Q60 3 89 17 L87 33 Q60 24 33 33 Z" fill="#24346F" />
          <path d="M33 31 Q60 21 87 31 L87.5 37.5 Q60 28 32.5 37.5 Z" fill="#D93A2B" />
          <path d="M37 36.5 Q60 29 83 36.5 Q75 43 60 43 Q45 43 37 36.5 Z" fill="#141A40" />
          <circle cx="60" cy="19" r="5.4" fill="#FFC42E" strokeWidth="1.8" />
          <path d="M60 15.5v7M56.5 19h7" stroke="#24346F" strokeWidth="1.8" />
        </g>
      );
    case 'inverno': // kasa: chapéu de palha, com neve em cima
      return (
        <g {...linha}>
          <path d="M9 43 Q34 12 60 5 Q86 12 111 43 Q60 29 9 43 Z" fill="#E9BE6B" />
          <path d="M60 6 L37 35.5M60 6 L83 35.5M60 6 L22 39M60 6 L98 39M60 6V33" stroke="#B98A3C" strokeWidth="1.6" fill="none" />
          <path d="M41 14 Q50 3 60 2.5 Q70 3 79 14 Q75 20 69.5 16 Q65 22 59.5 17 Q54 22.5 50 16.5 Q45 20 41 14 Z" fill="#FFFFFF" />
        </g>
      );
    case 'dormindo': // toalhinha dobrada na cabeça, como no onsen
      return (
        <g {...linha} transform="rotate(-5 60 18)">
          <path d="M42 11 h36 a3 3 0 0 1 3 3 v9 a3 3 0 0 1 -3 3 h-36 a3 3 0 0 1 -3 -3 v-9 a3 3 0 0 1 3 -3 Z" fill="#FFFFFF" />
          <path d="M39.5 20.5 h41" stroke="#B9C6EA" strokeWidth="1.8" />
          <path d="M46 12v13M49.5 12v13" stroke="#4C7BE0" strokeWidth="1.8" />
        </g>
      );
    case 'fome': // hachimaki torcida, de cozinheiro
      return (
        <g {...linha}>
          <path d="M85 32 l10 -8 l1 9 Z M86 35 l12 3 l-7 7 Z" fill="#FFFFFF" />
          <path d="M32.5 36 Q60 24 87.5 36" fill="none" stroke={N} strokeWidth="10" />
          <path d="M32.5 36 Q60 24 87.5 36" fill="none" stroke="#FFFFFF" strokeWidth="5.6" />
          <path d="M38 31.5l3.5 5M46 28.7l3.5 5M54.5 27.3l3.5 5M63.5 27.3l3.5 5M72 28.7l3.5 5M80 31.5l3.5 5" stroke="#2F5FC4" strokeWidth="2.4" />
        </g>
      );
    default: // hachimaki de festival
      return (
        <g {...linha}>
          <path d="M85 33 l13 -9 l0 10.5 Z M86 35 l14 4 l-9 7.5 Z" fill="#E2452B" />
          <path d="M33.5 32.5 Q60 21 86.5 32.5 L87.5 39.5 Q60 28 32.5 39.5 Z" fill="#E2452B" />
          <circle cx="60" cy="30.8" r="3.4" fill="#FFFFFF" strokeWidth="0" />
        </g>
      );
  }
}

function Rosto({ humor, id }: { humor: 'calmo' | 'feliz' | 'alerta' | 'sono'; id: string }) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <g clipPath={`url(#h${id})`}>
        <path d="M80 20 C96 44 92 70 62 74 L100 80 L104 20 Z" fill="#DDE3F2" opacity=".75" />
      </g>
      <ellipse cx="60" cy="61" rx="13" ry="9" fill="#EEF1FA" />
      <ellipse cx="42.5" cy="59.5" rx="5" ry="3.3" fill="#FFB0B8" />
      <ellipse cx="77.5" cy="59.5" rx="5" ry="3.3" fill="#FFB0B8" />
      {humor === 'feliz' || humor === 'sono' ? (
        <path d={humor === 'sono' ? 'M42.5 50.5q5.5 4.6 11 0M66.5 50.5q5.5 4.6 11 0' : 'M42.5 51.5q5.5-7 11 0M66.5 51.5q5.5-7 11 0'} stroke={N} strokeWidth="3.6" fill="none" />
      ) : (
        <g className="musubi-olhos">
          <g className="musubi-pupilas">
            <ellipse cx="48" cy="50" rx="5.6" ry="6.6" fill={N} />
            <ellipse cx="72" cy="50" rx="5.6" ry="6.6" fill={N} />
            <circle cx="50.2" cy="47.3" r="2.2" fill="#fff" />
            <circle cx="74.2" cy="47.3" r="2.2" fill="#fff" />
            <circle cx="46.2" cy="53" r="1" fill="#fff" opacity=".8" />
            <circle cx="70.2" cy="53" r="1" fill="#fff" opacity=".8" />
          </g>
        </g>
      )}
      {humor === 'alerta' && <path d="M40.5 42.5 L51 40.5 M79.5 42.5 L69 40.5" stroke={N} strokeWidth="3" />}
      {/* boca, língua e focinho */}
      {humor === 'feliz' ? (
        <>
          <path d="M51.5 62.5 Q60 65.5 68.5 62.5 Q68 74 60 74 Q52 74 51.5 62.5 Z" fill="#A32C3A" stroke={N} strokeWidth="2.6" />
          <path d="M55 70.5 Q60 66 65 70.5 Q63.5 75.5 60 75.5 Q56.5 75.5 55 70.5 Z" fill={ROSA} />
        </>
      ) : humor === 'alerta' ? (
        <ellipse cx="60" cy="66.5" rx="3" ry="3.4" fill={N} />
      ) : (
        <>
          {humor === 'calmo' && <path d="M57 65.5 h6 v2.5 a3 3 0 0 1 -6 0 Z" fill={ROSA} stroke={N} strokeWidth="1.8" />}
          <path d="M53 62.8 Q56.6 67.4 60 63 Q63.4 67.4 67 62.8" stroke={N} strokeWidth="2.7" fill="none" />
        </>
      )}
      <path d="M54.8 57 Q60 53.8 65.2 57 Q65.6 60.8 60 62.8 Q54.4 60.8 54.8 57 Z" fill={N} />
      <ellipse cx="58" cy="57.6" rx="1.9" ry="1" fill="#fff" opacity=".85" />
    </g>
  );
}

const CACHOS_TUFO = 'M49 21q1-5 6-4M62 14.5q5-1 6 4M72 24q4 1 3 5';
const CACHOS_E = 'M25 47q3-3 6 0M24 57q3 3 6 0M26 66q3-2 5 0';
const CACHOS_D = 'M89 47q3-3 6 0M90 57q3 3 6 0M89 66q3-2 5 0';

function Cabeca({ roupa, humor, id }: { roupa: Roupa; humor: 'calmo' | 'feliz' | 'alerta' | 'sono'; id: string }) {
  const comTufo = roupa === 'padrao' || roupa === 'viagem' || roupa === 'fome';
  return (
    <g className="musubi-cabeca">
      <Pelo d={comTufo ? `${CABECA}${TUFO}` : CABECA} />
      {comTufo && <path d={CACHOS_TUFO} fill="none" stroke={CACHO} strokeWidth="2.2" strokeLinecap="round" />}
      <Rosto humor={humor} id={id} />
      <g className="musubi-orelha-e">
        <Pelo d={ORELHA_E} cor={PELO_ORELHA} t={2.7} />
        <path d={CACHOS_E} fill="none" stroke={CACHO} strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <g className="musubi-orelha-d">
        <Pelo d={ORELHA_D} cor={PELO_ORELHA} t={2.7} />
        <path d={CACHOS_D} fill="none" stroke={CACHO} strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <Chapeu roupa={roupa} />
    </g>
  );
}

/** Dormindo: enrolado numa almofada zabuton, debaixo de uma coberta com ondas. */
function Dormindo({ id }: { id: string }) {
  return (
    <>
      <g {...linha}>
        <path d="M8 97 q-7 3 -6 9M112 97 q7 3 6 9" stroke="#FFC42E" strokeWidth="3" fill="none" />
        <path d="M12 94 Q60 88 108 94 Q114 103 108 112 Q60 118 12 112 Q6 103 12 94 Z" fill="#6A4FB3" strokeWidth="2.8" />
        <path d="M17 99 Q60 93.5 103 99" stroke="#A08BDD" fill="none" />
      </g>
      <Pelo d={cachos(103, 88, 7.6, 7.6, 7, 0.3, 0.58)} />
      <g className="musubi-coberta">
      <path d="M40 100 C40 70 58 58 78 60 C98 62 106 80 104 101 Q72 107 40 100 Z" fill="#3F74D8" stroke={N} strokeWidth="5.6" strokeLinejoin="round" />
      <path d="M40 100 C40 70 58 58 78 60 C98 62 106 80 104 101 Q72 107 40 100 Z" fill="#3F74D8" />
      <g clipPath={`url(#z${id})`} fill="none" stroke="#CFE0FF" strokeWidth="2">
        {[0, 1, 2, 3].map((l) => [0, 1, 2, 3, 4, 5].map((c) => {
          const x = 44 + c * 14 + (l % 2) * 7;
          const y = 74 + l * 10;
          return <path key={`${l}${c}`} d={`M${x - 7} ${y}a7 7 0 0 1 14 0M${x - 3.5} ${y}a3.5 3.5 0 0 1 7 0`} />;
        }))}
      </g>
      </g>
      <g transform="translate(-9 30) scale(.94) rotate(-7 60 48)">
        <Cabeca roupa="viagem" humor="sono" id={id} />
      </g>
      <Pelo d={cachos(34, 105, 7.2, 4.4, 7, 0, 0.6)} t={2.6} />
      <Pelo d={cachos(57, 106, 7.2, 4.4, 7, 0, 0.6)} t={2.6} />
      <g fill="none" stroke="#7C9BEA" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path className="musubi-z" d="M86 40h9l-9 9h9" />
        <path className="musubi-z musubi-z2" d="M100 24h8l-8 8h8" />
      </g>
    </>
  );
}

/** Os olhos acompanham o último toque em qualquer lugar da tela; fora da tela, as animações param. */
function useVida(ref: React.RefObject<SVGSVGElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const olhar = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height * 0.42);
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 120);
        el.style.setProperty('--olho-x', `${((dx / d) * 2.4 * k).toFixed(2)}px`);
        el.style.setProperty('--olho-y', `${((dy / d) * 2.1 * k).toFixed(2)}px`);
      });
    };
    window.addEventListener('pointermove', olhar, { passive: true });
    window.addEventListener('pointerdown', olhar, { passive: true });
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => el.toggleAttribute('data-fora', !e.isIntersecting)) : null;
    io?.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      window.removeEventListener('pointermove', olhar);
      window.removeEventListener('pointerdown', olhar);
    };
  }, [ref]);
}

export function Musubi({ pose = 'idle', size = 96, className, roupa = 'padrao', expressao = 'neutra', livre = false }: {
  pose?: Pose;
  size?: number;
  className?: string;
  roupa?: Roupa;
  expressao?: Expressao;
  /** de mãos livres: sem tigela, bandeira ou passaporte */
  livre?: boolean;
}) {
  const id = useId().replace(/:/g, '');
  const ref = useRef<SVGSVGElement>(null);
  useVida(ref);
  // A expressão manda na pose: feliz pula, dormindo fecha os olhos.
  const p: Pose = expressao === 'feliz' ? 'jump' : expressao === 'alerta' ? 'idle' : roupa === 'dormindo' ? 'sleep' : pose;
  const humor = expressao === 'alerta' ? 'alerta' : p === 'jump' ? 'feliz' : 'calmo';
  const manga = MANGA[roupa];
  const comTigela = roupa === 'fome' && p === 'idle' && !livre;
  // na viagem a mala fica no lado do rabo, então ele troca de lado
  const rabo = (
    <g transform={roupa === 'viagem' ? 'translate(120 6) scale(-1 1)' : undefined}>
      <g className="musubi-rabo">
        <path d="M41 100 Q28 99 21 89" stroke={N} strokeWidth="9" strokeLinecap="round" fill="none" />
        <path d="M41 100 Q28 99 21 89" stroke={PELO} strokeWidth="4" strokeLinecap="round" fill="none" />
        <Pelo d={RABO} t={2.8} />
      </g>
    </g>
  );
  return (
    <svg ref={ref} viewBox="0 0 120 120" width={size} height={size} overflow="visible" className={`musubi musubi-${p === 'jump' ? 'feliz' : p === 'sleep' ? 'sono' : 'calmo'} ${className ?? ''}`} role="img" aria-label="Musubi, o poodle mascote">
      <defs>
        <clipPath id={`h${id}`}><path d={CABECA} /></clipPath>
        <clipPath id={`t${id}`}><path d={TRONCO} /></clipPath>
        {p === 'sleep' && <clipPath id={`z${id}`}><path d="M40 100 C40 70 58 58 78 60 C98 62 106 80 104 101 Q72 107 40 100 Z" /></clipPath>}
      </defs>
      {p === 'sleep' ? <Dormindo id={id} /> : (
        <>
          {p === 'jump' && (
            <g fill="#FFC42E">
              <path d="M12 12l2.6 5.6 6.1.700-4.5 4.2 1.2 6.1L12 25.6l-5.4 3 1.2-6.1-4.5-4.2 6.1-.7z" />
              <path d="M108 10l2.2 4.7 5.1.6-3.8 3.5 1 5.1-4.5-2.5-4.5 2.5 1-5.1-3.8-3.5 5.1-.6z" />
            </g>
          )}
          {rabo}
          <Corpo roupa={roupa} id={id} />
          <Pelo d={`${PE_E}${PE_D}`} t={2.7} />
          {roupa === 'viagem' && (
            <g {...linha}>
              <path d="M38 72 Q60 88 82 72 L60 101 Z" fill="#2E9B63" />
              <path d={`${karakusa(47, 82, 4)}${karakusa(60, 87, 4)}${karakusa(55, 94, 2.6)}`} stroke="#E9FFF0" strokeWidth="1.8" fill="none" />
            </g>
          )}
          {/* braços */}
          {p === 'jump' ? (
            <>
              <Braco de={[43, 83]} ate={[19, 77]} manga={manga} almofada />
              <Braco de={[77, 83]} ate={[101, 77]} manga={manga} almofada />
            </>
          ) : (
            !comTigela && <Braco de={[44, 82]} ate={roupa === 'viagem' ? [30, 86] : [38, 96]} manga={manga} />
          )}
          {roupa === 'inverno' && (
            <g {...linha}>
              <path d="M39 70 Q60 86 81 70 L85 78 Q60 95 35 78 Z" fill="#E2452B" />
              <path d="M44 84 l-5 18 h11 l3 -15 Z" fill="#E2452B" />
              <path d="M42 95.5h10M48 80.5l-2 5M60 82.5v6M72 80.5l2 5" stroke="#FFD9CE" strokeWidth="2.6" />
            </g>
          )}
          <Cabeca roupa={roupa} humor={humor} id={id} />
          {p === 'idle' && !comTigela && (
            <g className="musubi-aceno">
              {roupa === 'trem' && !livre && (
                <g {...linha}>
                  <path d="M104 78 V40" strokeWidth="3" />
                  <path className="musubi-bandeira" d="M104 39 Q111 36 119 43 Q112 46 104 53 Z" fill="#3FA968" />
                </g>
              )}
              <Braco de={[76, 83]} ate={[102, 73]} manga={manga} almofada={livre || (roupa !== 'viagem' && roupa !== 'trem')} />
              {roupa === 'viagem' && !livre && (
                <g {...linha} transform="rotate(8 105 62)">
                  <rect x="96.5" y="50" width="17" height="22" rx="2.5" fill="#A32C3A" />
                  <circle cx="105" cy="58.5" r="3.8" fill="none" stroke="#FFC42E" strokeWidth="1.8" />
                  <path d="M101 66.5h8" stroke="#FFC42E" strokeWidth="1.8" />
                </g>
              )}
            </g>
          )}
          {comTigela && (
            <>
              <g {...linha}>
                <path className="musubi-hashi" d="M72 78 L98 44 M79 79 L106 50" stroke="#8A5A2E" strokeWidth="3.2" />
                <path d="M33 82 H87 C87 98 76 107 60 107 C44 107 33 98 33 82 Z" fill="#E2452B" />
                <path d="M37 91 q4 4 8 0 t8 0 8 0 8 0 8 0 6 0" stroke="#FFE1D6" fill="none" />
                <ellipse cx="60" cy="82" rx="27" ry="6.4" fill="#F6D9A0" />
                <path d="M40 82 q4 -4 8 0 t8 0 8 0 8 0" stroke="#D99A3E" fill="none" />
                <circle cx="73" cy="80.5" r="4.6" fill="#fff" strokeWidth="1.6" />
                <path d="M71.2 80.5 q2 -2.5 3.6 0" stroke="#F0688C" strokeWidth="1.6" fill="none" />
              </g>
              <Pelo d={cachos(36, 90, 5.4, 5.4, 7, 0.4, 0.6)} t={2.6} />
              <Pelo d={cachos(84, 90, 5.4, 5.4, 7, 0.4, 0.6)} t={2.6} />
            </>
          )}
          {roupa === 'viagem' && (
            <g {...linha}>
              <path d="M10 80 v-9 h13 v9" fill="none" strokeWidth="3.4" />
              <rect x="3" y="79" width="27" height="31" rx="6" fill="#FFC42E" />
              <path d="M10 85 v19 M23 85 v19" stroke="#C98E00" />
              <circle cx="10" cy="112.5" r="2.8" fill={N} strokeWidth="0" />
              <circle cx="23" cy="112.5" r="2.8" fill={N} strokeWidth="0" />
            </g>
          )}
          {roupa === 'inverno' && (
            <g fill="#fff" stroke="#8FB4E8" strokeWidth="1.4">
              <circle className="musubi-neve" cx="12" cy="8" r="2.8" />
              <circle className="musubi-neve musubi-neve2" cx="104" cy="4" r="2.4" />
              <circle className="musubi-neve musubi-neve3" cx="113" cy="22" r="2" />
            </g>
          )}
          {roupa === 'parque' && <path className="musubi-brilho" d="M80 1l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8z" fill="#FFF6D0" stroke={N} strokeWidth="1.4" strokeLinejoin="round" />}
          {expressao === 'alerta' && (
            <g className="musubi-aviso">
              <circle cx="16" cy="18" r="13.5" fill="#FFC42E" />
              <path d="M16 10 v9.5" stroke={N} strokeWidth="4.6" strokeLinecap="round" />
              <circle cx="16" cy="25.8" r="2.7" fill={N} />
            </g>
          )}
        </>
      )}
    </svg>
  );
}
