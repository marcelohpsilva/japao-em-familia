// Efeitos: confete e vibração. Os sons estão em som.ts.
import confetti from 'canvas-confetti';

const CORES = ['#D62D20', '#FFC72C', '#1565A6', '#FFF6E5', '#ff8a3d'];

export function soltarConfete(reduzido: boolean) {
  if (reduzido) return;
  confetti({
    particleCount: 90,
    spread: 75,
    origin: { y: 0.6 },
    colors: CORES,
    disableForReducedMotion: true,
  });
}

export function vibrar(ms = 30) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* sem vibração */
  }
}
