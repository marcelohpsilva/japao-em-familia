// Hora do dia no fuso certo e tema dia/noite. As cores do céu e do papel moram em cena/tinta.ts.
// O relógio segue a hora do Japão (ou o fuso de casa nos dias antes de chegar), nunca a do aparelho.
import type { Dia, Mundo, Roteiro } from '../types';
import { hourInTz, TZ_JAPAO } from './time';

export type FaixaCeu = 'manha' | 'dia' | 'por' | 'noite';

/** Faixa do céu pela hora decimal (ex.: 16.5 = 16:30): manhã 05–08, dia 08–16, pôr do sol 16–17:30, noite 17:30–05. */
export function faixaPorHora(hora: number): FaixaCeu {
  if (hora >= 5 && hora < 8) return 'manha';
  if (hora >= 8 && hora < 16) return 'dia';
  if (hora >= 16 && hora < 17.5) return 'por';
  return 'noite';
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

/** Tema efetivo. No automático, noite das 17:30 às 05:00. */
export function temaAtivo(pref: 'claro' | 'neon' | 'auto', faixa: FaixaCeu): 'claro' | 'neon' {
  if (pref === 'auto') return faixa === 'noite' ? 'neon' : 'claro';
  return pref;
}

/** Mundo de um dia; sem dia (antes ou depois da viagem), o mundo é o voo. */
export function mundoDoDia(dia?: Dia): Mundo {
  return dia && ['osaka', 'fuji', 'toquio'].includes(dia.mundo) ? dia.mundo : 'voo';
}
