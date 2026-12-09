// Item 13: "Levar hoje". Coluna levar (itens separados por ";"), juntada por dia.
// As caixinhas ficam só no aparelho e não dão moedas.
import type { Item } from '../types';
import type { Cartao } from './game';

export function separarLevar(texto?: string): string[] {
  return (texto ?? '')
    .split(';')
    .map((x) => x.trim())
    .filter(Boolean);
}

function norm(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
}

export interface CoisaParaLevar {
  texto: string;
  chave: string;
  /** de quais itens veio */
  itens: Item[];
}

/** Junta o "levar" dos itens decididos do dia, sem repetir (ignora maiúsculas e acentos). */
export function levarDoDia(data: string, cartoes: Cartao[]): CoisaParaLevar[] {
  const mapa = new Map<string, CoisaParaLevar>();
  for (const c of cartoes) {
    for (const i of c.itens) {
      for (const t of separarLevar(i.levar)) {
        const n = norm(t);
        const ja = mapa.get(n);
        if (ja) {
          if (!ja.itens.includes(i)) ja.itens.push(i);
        } else {
          mapa.set(n, { texto: t, chave: `levar:${data}:${n}`, itens: [i] });
        }
      }
    }
  }
  return [...mapa.values()];
}
