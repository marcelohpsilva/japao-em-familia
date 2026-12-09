// Temas por mundo e céu por hora (V1 do guia visual).
// O céu segue a hora do Japão (ou o fuso de casa nos dias antes de chegar), nunca a do aparelho.
import type { Dia, Mundo, Roteiro } from '../types';
import { hourInTz, TZ_JAPAO } from './time';

export interface Tema {
  nome: string;
  kanji: string;
  /** cor de destaque (etiquetas, fallback das linhas) */
  destaque: string;
  /** cor de apoio */
  apoio: string;
  /** texto sobre a cor de destaque */
  textoDestaque: string;
}

// Guia visual, seção 4.2.
export const TEMAS: Record<Mundo, Tema> = {
  voo: { nome: 'Voo', kanji: '空', destaque: '#38BDF8', apoio: '#0F172A', textoDestaque: '#0F172A' },
  osaka: { nome: 'Osaka', kanji: '大阪', destaque: '#DC2626', apoio: '#FACC15', textoDestaque: '#F8FAFC' },
  fuji: { nome: 'Fuji', kanji: '富士', destaque: '#2563EB', apoio: '#F8FAFC', textoDestaque: '#F8FAFC' },
  toquio: { nome: 'Tóquio', kanji: '東京', destaque: '#1E3A8A', apoio: '#F43F5E', textoDestaque: '#F8FAFC' },
};

export type FaixaCeu = 'manha' | 'dia' | 'por' | 'noite';

export interface Ceu {
  faixa: FaixaCeu;
  /** cor do alto do céu */
  topo: string;
  /** cor perto do horizonte */
  base: string;
}

// Seção 4.3: manhã = versão mais clara do dia; pôr do sol igual em todos os mundos.
const CEU: Record<Mundo, Record<'manha' | 'dia' | 'noite', [string, string]>> = {
  voo: { manha: ['#BAE6FD', '#F0F9FF'], dia: ['#7DD3FC', '#E0F2FE'], noite: ['#0F172A', '#1E3A8A'] },
  osaka: { manha: ['#FECACA', '#FFFBEB'], dia: ['#FCA5A5', '#FEF3C7'], noite: ['#0B1120', '#451A03'] },
  fuji: { manha: ['#BFDBFE', '#FFFFFF'], dia: ['#93C5FD', '#F8FAFC'], noite: ['#0B1120', '#172554'] },
  toquio: { manha: ['#C7D2FE', '#FDF2F8'], dia: ['#A5B4FC', '#FCE7F3'], noite: ['#0B1120', '#312E81'] },
};
const POR_DO_SOL: [string, string] = ['#7C3AED', '#FB923C'];

/** Faixa do céu pela hora decimal (ex.: 16.5 = 16:30): manhã 05–08, dia 08–16, pôr do sol 16–17:30, noite 17:30–05. */
export function faixaPorHora(hora: number): FaixaCeu {
  if (hora >= 5 && hora < 8) return 'manha';
  if (hora >= 8 && hora < 16) return 'dia';
  if (hora >= 16 && hora < 17.5) return 'por';
  return 'noite';
}

export function ceuPorHora(hora: number, mundo: Mundo): Ceu {
  const faixa = faixaPorHora(hora);
  const [topo, base] = faixa === 'por' ? POR_DO_SOL : (CEU[mundo] ?? CEU.osaka)[faixa];
  return { faixa, topo, base };
}

/** Fuso do relógio do céu: Japão, ou o fuso de casa antes de chegar ao Japão. */
export function fusoDoDia(roteiro: Roteiro, data: string): string {
  return data < roteiro.viagem.inicio_japao ? roteiro.viagem.embarque_fuso : TZ_JAPAO;
}

/** Hora decimal (ex.: 19.5) de um instante num fuso. */
export function horaDecimal(ms: number, tz: string): number {
  const min = new Intl.DateTimeFormat('en-US', { timeZone: tz, minute: '2-digit' }).format(new Date(ms));
  return hourInTz(ms, tz) + Number(min) / 60;
}

/** V3: tema efetivo. No automático, néon na mesma faixa de noite do céu (17:30–05:00). */
export function temaAtivo(pref: 'claro' | 'neon' | 'auto', faixa: FaixaCeu): 'claro' | 'neon' {
  if (pref === 'auto') return faixa === 'noite' ? 'neon' : 'claro';
  return pref;
}

/** Mundo de um dia; sem dia (antes ou depois da viagem), o mundo é o voo. */
export function mundoDoDia(dia?: Dia): Mundo {
  return dia && TEMAS[dia.mundo] ? dia.mundo : 'voo';
}
