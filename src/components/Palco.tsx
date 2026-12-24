// O palco: cenário de papel que reage ao dedo, com o sol que se arrasta para ver o dia passar.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cena, type CenaId } from '../cena/cenas';
import { Motor, type Ator, type ClimaCena } from '../cena/motor';
import { SEGREDOS } from '../cena/segredos';
import { HORA_MAX, HORA_MIN, horaDoX, luzDaHora, posicaoDoAstro, textoDaHora } from '../cena/tinta';
import { vibrar } from '../lib/fx';
import { koto, som } from '../lib/som';
import { useVisivelNaTela } from '../lib/hooks';
import { ouvirInclinacao, pedirInclinacao } from '../lib/inclinar';
import { acharSegredo } from '../lib/segredosAchados';
import { useStore } from '../lib/store';

/** O alto do céu está escuro a ponto de pedir letra branca? */
export function ceuEscuro(hora: number, id: CenaId, nublado = 0) {
  const [r, g, b] = luzDaHora(hora, cena(id).mundo, nublado).topo;
  return r * 0.299 + g * 0.587 + b * 0.114 < 122;
}

export interface Marco { hora: number; titulo: string }

interface Props {
  id: CenaId;
  hora: number;
  /** hora escrita no sol, quando não é a mesma da luz (madrugada, antes das 5h) */
  rotuloHora?: string;
  clima?: ClimaCena | null;
  /** compromissos do dia: viram pontos no caminho do sol, e o sol gruda neles */
  marcos?: Marco[];
  /** sem isto, o sol não se arrasta */
  onHora?(h: number): void;
  onSegredo?(id: string, novo: boolean): void;
  onMotor?(m: Motor | null): void;
  onToque?(a: Ator | null): void;
  dica?: string;
  className?: string;
  children?: React.ReactNode;
}

const GRUDA = 0.16; // horas
const BEIRA = 42; // px: metade da etiqueta da hora, com folga

export function Palco({ id, hora, rotuloHora, clima, marcos = [], onHora, onSegredo, onMotor, onToque, dica, className = '', children }: Props) {
  const { ajustes } = useStore();
  // vale o ajuste do app ou o do próprio celular
  const reduzido = ajustes.animReduzidas || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const caixa = useRef<HTMLElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const motor = useRef<Motor | null>(null);
  const [astro, setAstro] = useState<{ x: number; y: number; larg: number } | null>(null);
  const [pegou, setPegou] = useState(false);
  const visivel = useVisivelNaTela(caixa);
  const cb = useRef({ onSegredo, onToque });
  cb.current = { onSegredo, onToque };

  useLayoutEffect(() => {
    const m = new Motor(tela.current!, {
      arco: !!onHora,
      reduzido,
      aoTocar: (a) => {
        koto();
        cb.current.onToque?.(a);
      },
      aoSegredo: (s) => {
        const novo = acharSegredo(s);
        if (novo) {
          vibrar(60);
          som((b) => b.segredo());
        }
        cb.current.onSegredo?.(s, novo);
      },
    });
    motor.current = m;
    onMotor?.(m);
    const medir = () => {
      const r = caixa.current!.getBoundingClientRect();
      m.tamanho(Math.round(r.width), Math.round(r.height));
      caixa.current!.style.setProperty('--s', String(m.escala));
      setAstro({ ...m.astroPx(horaRef.current), larg: r.width });
    };
    m.trocar(cena(id));
    m.setHora(hora, true);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(caixa.current!);
    return () => {
      ro.disconnect();
      m.destruir();
      motor.current = null;
      onMotor?.(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const horaRef = useRef(hora);
  horaRef.current = hora;
  useEffect(() => motor.current?.trocar(cena(id)), [id]);
  useEffect(() => motor.current?.setClima(clima ?? null), [clima]);
  useEffect(() => motor.current?.setReduzido(reduzido), [reduzido]);
  const chaveMarcos = marcos.map((m) => m.hora.toFixed(2)).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => motor.current?.setMarcos(marcos.map((m) => m.hora)), [chaveMarcos]);
  useEffect(() => {
    motor.current?.setHora(hora, pegou);
    const px = motor.current?.astroPx(hora);
    setAstro((a) => (px ? { ...px, larg: a?.larg ?? caixa.current!.clientWidth } : null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hora]);
  useEffect(() => motor.current?.ligar(visivel), [visivel]);
  useEffect(() => {
    if (!ajustes.inclinar || reduzido || !visivel) return;
    const parar = ouvirInclinacao((v) => motor.current?.inclinar(v));
    return () => {
      parar();
      motor.current?.inclinar(0);
    };
  }, [ajustes.inclinar, reduzido, visivel]);

  // A barra de cima, que fica por cima do céu, acompanha: letra branca ou escura.
  const escuro = ceuEscuro(hora, id, clima?.nublado);
  const cheio = className.includes('palco-cheio');
  useEffect(() => {
    if (cheio) return;
    document.documentElement.dataset.ceuTopo = escuro ? 'escuro' : 'claro';
  }, [escuro, cheio]);

  // ---------- dedo no cenário ----------
  const g = useRef<{ x0: number; y0: number; x: number; t: number; v: number; arrasta: boolean } | null>(null);
  const desceu = (e: React.PointerEvent) => {
    if (ajustes.inclinar) void pedirInclinacao();
    g.current = { x0: e.clientX, y0: e.clientY, x: e.clientX, t: e.timeStamp, v: 0, arrasta: false };
  };
  const moveu = (e: React.PointerEvent) => {
    const p = g.current;
    if (!p) return;
    if (!p.arrasta && Math.abs(e.clientX - p.x0) > 7) {
      p.arrasta = true;
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    }
    if (!p.arrasta) return;
    const dt = Math.max(1, e.timeStamp - p.t) / 1000;
    p.v = p.v * 0.6 + ((e.clientX - p.x) / dt) * 0.4;
    motor.current?.arrastar(e.clientX - p.x);
    p.x = e.clientX;
    p.t = e.timeStamp;
  };
  const subiu = (e: React.PointerEvent) => {
    const p = g.current;
    g.current = null;
    if (!p) return;
    if (p.arrasta) motor.current?.soltar(e.timeStamp - p.t > 90 ? 0 : p.v);
    else if (e.type === 'pointerup' && Math.abs(e.clientY - p.y0) < 10) {
      const r = caixa.current!.getBoundingClientRect();
      motor.current?.tocar(e.clientX - r.left, e.clientY - r.top);
    }
  };

  // ---------- dedo no sol ----------
  const grudado = useRef<number | null>(null);
  const mudar = useCallback((h: number) => {
    let novo = Math.min(HORA_MAX - 0.02, Math.max(HORA_MIN, h));
    const perto = marcos.reduce<Marco | null>((m, x) => (Math.abs(x.hora - novo) < GRUDA && (!m || Math.abs(x.hora - novo) < Math.abs(m.hora - novo)) ? x : m), null);
    if (perto) novo = perto.hora;
    if (perto && grudado.current !== perto.hora) {
      koto();
      vibrar(12);
    }
    grudado.current = perto?.hora ?? null;
    onHora?.(novo);
  }, [marcos, onHora]);
  const doDedo = (e: React.PointerEvent) => {
    const r = caixa.current!.getBoundingClientRect();
    mudar(horaDoX((e.clientX - r.left) / r.width));
  };
  const inicioSol = useRef<{ x: number; y: number; moveu: boolean } | null>(null);
  const rotulo = marcos.filter((m) => m.hora <= hora + 0.01).pop();

  return (
    <section ref={caixa} className={`palco ${className}`} data-ceu={escuro ? 'escuro' : 'claro'}>
      <canvas ref={tela} className="palco-tela" role="img" aria-label={`Cenário interativo: ${cena(id).rotulo}. Toque nas peças para brincar.`}
        onPointerDown={desceu} onPointerMove={moveu} onPointerUp={subiu} onPointerCancel={subiu} />
      {onHora && astro && (
        <div
          className={`palco-astro ${pegou ? 'pegou' : ''} ${dica ? 'com-dica' : ''} ${posicaoDoAstro(hora).lua ? 'lua' : ''} ${astro.x > astro.larg * 0.6 ? 'na-direita' : ''}`}
          style={{ left: astro.x, top: astro.y }}
          role="slider"
          tabIndex={0}
          aria-label="Hora do dia. Arraste o sol para ver o dia passar"
          aria-valuemin={HORA_MIN}
          aria-valuemax={HORA_MAX}
          aria-valuenow={Math.round(hora * 100) / 100}
          aria-valuetext={`${rotuloHora ?? textoDaHora(hora)}${rotulo ? `, ${rotulo.titulo}` : ''}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            inicioSol.current = { x: e.clientX, y: e.clientY, moveu: false };
            setPegou(true);
          }}
          onPointerMove={(e) => {
            const s = inicioSol.current;
            if (!s) return;
            if (!s.moveu && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 4) return;
            s.moveu = true;
            doDedo(e);
          }}
          onPointerUp={(e) => {
            const s = inicioSol.current;
            inicioSol.current = null;
            setPegou(false);
            // toque sem arrastar: passa para o cenário (tem segredo na lua)
            if (s && !s.moveu) {
              const r = caixa.current!.getBoundingClientRect();
              motor.current?.tocar(e.clientX - r.left, e.clientY - r.top);
            }
          }}
          onPointerCancel={() => {
            inicioSol.current = null;
            setPegou(false);
          }}
          onKeyDown={(e) => {
            const d = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25 }[e.key];
            if (d) {
              e.preventDefault();
              onHora(Math.min(HORA_MAX - 0.02, Math.max(HORA_MIN, hora + d)));
            }
          }}
        >
          {/* perto da beirada, a etiqueta da hora escorrega para não ser cortada */}
          <span className="palco-hora" aria-hidden="true" style={{ marginLeft: Math.max(0, BEIRA - astro.x) - Math.max(0, astro.x + BEIRA - astro.larg) }}>{rotuloHora ?? textoDaHora(hora)}</span>
          {dica && <span className="palco-dica" aria-hidden="true">{dica}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

export const segredoPorId = (id: string) => SEGREDOS.find((s) => s.id === id)!;
