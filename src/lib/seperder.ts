// Item 14: ponto de encontro do dia e o cartão "Se a gente se perder".
// Telefones e endereços vêm só da planilha (nada no repositório).
import type { Contato, Dia, Roteiro } from '../types';

/** Primeiro ponto de encontro do dia (itens decididos, na ordem da planilha). */
export function pontoEncontroDoDia(roteiro: Roteiro, data: string): string | undefined {
  return roteiro.itens.find(
    (i) => i.data === data && i.ponto_encontro && i.status !== 'ideia' && i.status !== 'fechado',
  )?.ponto_encontro;
}

function norm(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\(.*?\)/g, '').trim();
}

export interface HotelDaNoite {
  nome: string;
  endereco_jp?: string;
  telefone?: string;
}

/**
 * Hotel da noite: nome da aba Dias; endereço em japonês do contato do hotel com o mesmo nome,
 * ou do último item tipo hotel com endereço até esse dia.
 */
export function hotelDaNoite(roteiro: Roteiro, dia: Dia): HotelDaNoite | null {
  if (!dia.hotel) return null;
  const alvo = norm(dia.hotel);
  const contato = roteiro.contatos.find((c) => {
    if (c.tipo !== 'hotel') return false;
    const n = norm(c.nome);
    return n && alvo && (n.includes(alvo) || alvo.includes(n));
  });
  let endereco = contato?.endereco_jp;
  if (!endereco) {
    const itens = roteiro.itens.filter((i) => i.tipo === 'hotel' && i.endereco_jp && i.data <= dia.data);
    endereco = itens[itens.length - 1]?.endereco_jp;
  }
  return { nome: dia.hotel, endereco_jp: endereco, telefone: contato?.telefone };
}

export function telefonesDaFamilia(roteiro: Roteiro): Contato[] {
  return roteiro.contatos.filter((c) => c.tipo === 'familia' && c.telefone);
}

export const FRASE_PERDIDO = {
  jp: '家族とはぐれました。この番号に電話するのを手伝ってもらえますか？',
  romaji: 'Kazoku to haguremashita. Kono bangō ni denwa suru no o tetsudatte moraemasu ka?',
  pt: 'Perdi minha família. Pode me ajudar a ligar para este número?',
};
