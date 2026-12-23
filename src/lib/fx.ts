// Efeitos: confete, som curto ("pling") e vibração. Som vem desligado por padrão.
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

let ctx: AudioContext | null = null;
export function pling(ligado: boolean) {
  if (!ligado) return;
  try {
    ctx ??= new AudioContext();
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(988, t);
    o.frequency.setValueAtTime(1319, t + 0.07);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.26);
  } catch {
    /* sem áudio */
  }
}

export function vibrar(ms = 30) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* sem vibração */
  }
}

// Notas da escala miyako-bushi (a do koto): qualquer sequência de toques soa japonesa.
const KOTO = [293.66, 311.13, 392, 440, 466.16, 587.33, 622.25, 783.99, 880];
let ultimaNota = 3;
/** Uma corda beliscada, para os toques no cenário. Só com o som ligado. */
export function koto(ligado: boolean, nota?: number) {
  if (!ligado) return;
  try {
    ctx ??= new AudioContext();
    const n = nota ?? Math.max(0, Math.min(KOTO.length - 1, ultimaNota + [-2, -1, 1, 1, 2][(Math.random() * 5) | 0]));
    ultimaNota = n;
    const t = ctx.currentTime;
    for (const [mult, vol] of [[1, 0.12], [2, 0.04], [3, 0.018]]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = KOTO[n % KOTO.length] * mult;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0004, t + 0.9 / mult);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 1);
    }
  } catch {
    /* sem áudio */
  }
}
