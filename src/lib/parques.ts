// Parques: identificação pelo texto da planilha e cores genéricas (V5). Sem logos nem marcas.
import type { Dia, Roteiro } from '../types';

export type ParqueId = 'usj' | 'disneysea' | 'disneyland' | 'fujiq' | 'nagashima' | 'yomiuriland' | 'outro';

interface InfoParque {
  nome: string;
  fundo: string;
  cor: string;
  apoio: string;
}

export const PARQUES: Record<ParqueId, InfoParque> = {
  usj: { nome: 'Universal Studios Japan', fundo: '#BFDBFE', cor: '#1D4ED8', apoio: '#DC2626' },
  disneysea: { nome: 'Tokyo DisneySea', fundo: '#C7D2FE', cor: '#1E3A8A', apoio: '#F59E0B' },
  disneyland: { nome: 'Tokyo Disneyland', fundo: '#E9D5FF', cor: '#6D28D9', apoio: '#F59E0B' },
  fujiq: { nome: 'Fuji-Q Highland', fundo: '#FEE2E2', cor: '#DC2626', apoio: '#F8FAFC' },
  nagashima: { nome: 'Nagashima Spa Land', fundo: '#DCFCE7', cor: '#15803D', apoio: '#2563EB' },
  yomiuriland: { nome: 'Yomiuriland', fundo: '#FCE7F3', cor: '#15803D', apoio: '#EC4899' },
  outro: { nome: 'Parque', fundo: '#FEF3C7', cor: '#B45309', apoio: '#F59E0B' },
};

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
