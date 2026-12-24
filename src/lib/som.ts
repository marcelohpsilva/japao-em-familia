// Quem liga, libera e desliga o som. Os instrumentos estão em banda.ts.
// O celular só deixa tocar áudio depois de um toque na tela (o iPhone é o mais rígido): o primeiro toque
// em qualquer lugar do app libera, e daí em diante os jogos podem tocar no meio da partida.
import { Banda, type Trilho } from './banda';

let ctx: AudioContext | null = null;
let banda: Banda | null = null;
let ligado = false;
let liberado = false;
let ultimoToque = -1e9;
let partidas = 0;
let soneca: ReturnType<typeof setTimeout> | undefined;
let nota = 3;

function abrir(): Banda | null {
  try {
    if (!ctx) {
      // toca junto com a música de outro app e respeita a chave do silencioso do iPhone
      const sessao = (navigator as { audioSession?: { type: string } }).audioSession;
      if (sessao) sessao.type = 'ambient';
      ctx = new AudioContext();
      ctx.onstatechange = () => {
        if (ctx?.state === 'running') liberado = true;
      };
      const b = (banda = new Banda(ctx));
      const afinar = () => void (b.aquecer() && setTimeout(afinar, 70));
      setTimeout(afinar, 400);
    }
    if (ctx.state === 'running') liberado = true;
    else void ctx.resume().catch(() => {});
    return banda;
  } catch {
    return null; // aparelho sem áudio
  }
}

/** Sem nada tocando, o áudio cochila para não gastar bateria. */
function cochilar() {
  clearTimeout(soneca);
  soneca = setTimeout(() => {
    if (!partidas && ctx?.state === 'running') void ctx.suspend();
  }, 4000);
}

function tocar(f: (b: Banda) => void) {
  if (!ligado || document.visibilityState !== 'visible') return;
  const b = abrir();
  if (!b || !ctx) return;
  // ainda bloqueado: se ficasse na fila, tudo tocaria junto quando o celular liberasse
  if (ctx.state !== 'running' && !liberado && performance.now() - ultimoToque > 700) return;
  try {
    f(b);
  } catch {
    /* sem áudio */
  }
  cochilar();
}

export function usarSom(sim: boolean) {
  const mudou = ligado !== sim;
  ligado = sim;
  if (!sim) void ctx?.suspend().catch(() => {});
  // ligou agora, com o dedo: responde com um sininho (e já libera o áudio no iPhone)
  else if (mudou && performance.now() - ultimoToque < 700) tocar((b) => b.moeda());
}

const tocouNaTela = () => {
  ultimoToque = performance.now();
  if (!ligado || (liberado && ctx?.state !== ('interrupted' as AudioContextState))) return;
  abrir();
  cochilar();
};
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(e, tocouNaTela, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') return;
  // guardou o celular: silêncio na hora, e o próximo toque libera de novo
  liberado = false;
  void ctx?.suspend().catch(() => {});
});

/** Enquanto a partida corre, o áudio não cochila. Devolve quem avisa que ela parou. */
export function comecouPartida(): () => void {
  partidas++;
  if (ligado) abrir();
  return () => {
    partidas--;
    cochilar();
  };
}

/** O barulho contínuo do carrinho. Nulo com o som desligado. */
export function abrirTrilho(): Trilho | null {
  if (!ligado) return null;
  try {
    return abrir()?.trilho() ?? null;
  } catch {
    return null;
  }
}

/** Um som da banda, se o som estiver ligado: `som((b) => b.latido())`. */
export const som = tocar;

/** Corda de koto. Sem dizer a nota, passeia pela escala. */
export function koto(n?: number, vol?: number) {
  nota = n ?? Math.max(0, Math.min(8, nota + [-2, -1, 1, 1, 2][(Math.random() * 5) | 0]));
  tocar((b) => b.koto(nota, vol));
}
