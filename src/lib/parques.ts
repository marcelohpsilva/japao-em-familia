// Parques: identificação pelo texto da planilha.
import type { Dia, Roteiro } from '../types';

export type ParqueId = 'usj' | 'disneysea' | 'disneyland' | 'fujiq' | 'nagashima' | 'yomiuriland' | 'outro';

/** Acha o parque pelo texto da coluna parque da aba Dias ou pelo título do item tipo parque. */
export function identificarParque(texto: string): ParqueId {
  const t = texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/disney\s*sea/.test(t)) return 'disneysea';
  if (/disney\s*land|disneyland/.test(t)) return 'disneyland';
  if (/\busj\b|universal/.test(t)) return 'usj';
  if (/fuji\s*-?\s*q/.test(t)) return 'fujiq';
  if (/nagashima/.test(t)) return 'nagashima';
  if (/yomiuri/.test(t)) return 'yomiuriland';
  return 'outro';
}

/** Dia de parque: tem item tipo parque (ou tipo_dia = parque). */
export function parqueDoDia(roteiro: Roteiro, dia: Dia): ParqueId | null {
  const item = roteiro.itens.find((i) => i.data === dia.data && i.tipo === 'parque' && i.status !== 'fechado' && i.status !== 'ideia');
  if (!item && dia.tipo_dia !== 'parque') return null;
  return identificarParque(`${dia.parque ?? ''} ${item?.titulo ?? ''}`);
}
