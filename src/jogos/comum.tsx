// Peças que os três jogos dividem.
import { useEffect, useRef } from 'react';

export interface JogoProps {
  /** parado por cima: pausa ou tela de resultado */
  pausado: boolean;
  /** recorde antes desta partida */
  recorde: number;
  onFim(pontos: number, resumo?: React.ReactNode): void;
}

/** Chama `quadro` a cada quadro da tela, com o tempo que passou em segundos (no máximo 50 ms). */
export function useLaco(quadro: (dt: number) => void, pausado: boolean) {
  const f = useRef(quadro);
  f.current = quadro;
  useEffect(() => {
    if (pausado) return;
    let raf = 0;
    let antes = performance.now();
    const passo = (agora: number) => {
      raf = requestAnimationFrame(passo);
      const dt = Math.min(0.05, (agora - antes) / 1000);
      antes = agora;
      f.current(dt);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [pausado]);
}

/** O dedo continua valendo mesmo se escorregar para fora do elemento. */
export function prender(e: React.PointerEvent) {
  try {
    e.currentTarget.setPointerCapture(e.pointerId);
  } catch {
    /* o dedo já saiu da tela */
  }
}

const METAL = ['#D6DBEC', '#D08B4C', '#C3CCE4', '#FFC42E'];
const METAL_2 = ['#C3CADF', '#A9672F', '#97A4C6', '#D99A06'];
const NOME_METAL = ['sem medalha', 'medalha de bronze', 'medalha de prata', 'medalha de ouro'];
export function Medalha({ nivel, t = 44, apagada = false }: { nivel: 0 | 1 | 2 | 3; t?: number; apagada?: boolean }) {
  return (
    <svg viewBox="0 0 48 56" width={t} height={(t * 56) / 48} role="img" aria-label={apagada ? `${NOME_METAL[nivel]}, ainda não` : NOME_METAL[nivel]} className={`medalha ${apagada ? 'medalha-falta' : ''}`}>
      <path d="M12 2h10l4 16H16z" fill="#E2452B" />
      <path d="M36 2H26l-4 16h10z" fill="#2F5FC4" />
      <circle cx="24" cy="35" r="18.5" fill={METAL_2[nivel]} />
      <circle cx="24" cy="33.5" r="18.5" fill={METAL[nivel]} />
      <circle cx="24" cy="33.5" r="13.5" fill="#fff" opacity=".38" />
      <g fill={METAL_2[nivel]}>
        <ellipse cx="24" cy="37.5" rx="6.2" ry="5" />
        <circle cx="15.8" cy="31.5" r="2.7" />
        <circle cx="21" cy="26.8" r="2.7" />
        <circle cx="27" cy="26.8" r="2.7" />
        <circle cx="32.2" cy="31.5" r="2.7" />
      </g>
    </svg>
  );
}
