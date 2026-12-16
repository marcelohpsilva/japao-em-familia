// Foto ilustrativa dos pratos: resumo da Wikipédia (campo thumbnail).
// A rede e o cache offline ficam por conta do service worker (vite.config.ts): o app só pede.
import { kvGet, kvSet } from './db';

const HOSTS = ['en', 'pt'] as const;

interface Resumo {
  type?: string;
  thumbnail?: { source: string };
}

/** 'achou' = tem foto; 'sem_foto' = a Wikipédia respondeu mas não há imagem; 'erro' = sem rede ou bloqueado. */
export type ResultadoFoto = { estado: 'achou'; url: string } | { estado: 'sem_foto' } | { estado: 'erro' };

async function resumo(lingua: string, titulo: string): Promise<ResultadoFoto> {
  try {
    const r = await fetch(`https://${lingua}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titulo.replace(/ /g, '_'))}`);
    if (r.status === 404) return { estado: 'sem_foto' };
    if (!r.ok) return { estado: 'erro' };
    const j = (await r.json()) as Resumo;
    return j.thumbnail?.source ? { estado: 'achou', url: j.thumbnail.source } : { estado: 'sem_foto' };
  } catch {
    return { estado: 'erro' };
  }
}

const memoria = new Map<string, Promise<ResultadoFoto>>();

/**
 * Cadeia: en.wikipedia → pt.wikipedia → título da cozinha (en). Sem nada, o cartão mostra
 * um quadrado colorido com o nome do prato. Só resultados "achou" ficam guardados no aparelho.
 */
export function buscarFoto(titulo: string, cozinha?: string): Promise<ResultadoFoto> {
  const chave = `${titulo}|${cozinha ?? ''}`;
  let p = memoria.get(chave);
  if (!p) {
    p = (async () => {
      const guardadas = (await kvGet<Record<string, string>>('fotos')) ?? {};
      if (guardadas[chave]) return { estado: 'achou', url: guardadas[chave] } as ResultadoFoto;
      let houveErro = false;
      const tentativas: [string, string][] = HOSTS.map((l) => [l, titulo]);
      if (cozinha) tentativas.push(['en', cozinha]);
      for (const [lingua, t] of tentativas) {
        const r = await resumo(lingua, t);
        if (r.estado === 'achou') {
          await kvSet('fotos', { ...((await kvGet<Record<string, string>>('fotos')) ?? {}), [chave]: r.url });
          return r;
        }
        if (r.estado === 'erro') houveErro = true;
      }
      return houveErro ? { estado: 'erro' } : { estado: 'sem_foto' };
    })();
    memoria.set(chave, p);
    // Erro de rede não vale para sempre: tenta de novo na próxima vez.
    void p.then((r) => {
      if (r.estado === 'erro') memoria.delete(chave);
    });
  }
  return p;
}

/** Cor estável (por título) para o quadrado de reserva quando não há foto. */
export function corDoPrato(nome: string): string {
  let h = 0;
  for (const c of nome) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h} 70% 82%)`;
}

/** Baixa as fotos em segundo plano, com internet, para o service worker guardá-las para o modo offline. */
export async function preCarregarFotos(pedidos: { titulo: string; cozinha?: string }[], sinal: { cancelado: boolean }) {
  const vistos = new Set<string>();
  const fila = pedidos.filter((p) => {
    const k = `${p.titulo}|${p.cozinha ?? ''}`;
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
  let i = 0;
  const trabalhador = async () => {
    while (i < fila.length && !sinal.cancelado && navigator.onLine) {
      const p = fila[i++];
      const r = await buscarFoto(p.titulo, p.cozinha);
      if (r.estado === 'achou') {
        try {
          await new Promise<void>((ok) => {
            const img = new Image();
            img.onload = img.onerror = () => ok();
            img.src = r.url;
          });
        } catch {
          /* tudo bem */
        }
      }
    }
  };
  await Promise.all([trabalhador(), trabalhador(), trabalhador()]);
}
