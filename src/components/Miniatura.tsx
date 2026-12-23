// Fotos paradas dos cenários (mapa) e das peças escondidas (álbum), desenhadas quando chegam perto da tela.
import { useEffect, useRef } from 'react';
import { cena, type CenaId } from '../cena/cenas';
import { fotografar, fotografarPeca } from '../cena/motor';

function useQuandoPerto(ref: React.RefObject<HTMLCanvasElement | null>, desenhar: (c: HTMLCanvasElement) => void, chave: string) {
  const f = useRef(desenhar);
  f.current = desenhar;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      requestAnimationFrame(() => f.current(el));
    }, { rootMargin: '300px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, chave]);
}

export function Miniatura({ id, hora, w, h, zoom = 1 }: { id: CenaId; hora: number; w: number; h: number; zoom?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useQuandoPerto(ref, (c) => fotografar(c, cena(id), hora, w, h, zoom), `${id}|${hora}|${w}`);
  return <canvas ref={ref} style={{ width: w, height: h }} aria-hidden="true" />;
}

export function RetratoSegredo({ cenaId, id, lado = 76 }: { cenaId: CenaId; id: string; lado?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useQuandoPerto(ref, (c) => fotografarPeca(c, cena(cenaId), `segredo-${id}`, lado), id);
  return <canvas ref={ref} style={{ width: lado, height: lado }} aria-hidden="true" />;
}
