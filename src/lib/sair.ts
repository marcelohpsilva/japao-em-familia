// Item 15: "Hora de sair" para o próximo compromisso crítico com hora.
// Só dados da planilha: hora do item − duracao_min do transporte logo antes − folga.
import type { Cartao } from './game';

export const FOLGA_SAIR_MIN = 10;
/** Destaque quando faltar menos que isso para a hora de sair. */
export const ALERTA_SAIR_MIN = 15;

export interface HoraDeSair {
  alvo: Cartao;
  /** instante de saída; sem duração do trajeto na planilha, fica indefinido */
  sairMs?: number;
  trajetoMin?: number;
  transporte?: Cartao;
}

export function proximaSaida(cartoes: Cartao[], agoraMs: number, feitos: Record<string, number>): HoraDeSair | null {
  const k = cartoes.findIndex((c) => c.critico && c.inicio !== undefined && c.inicio > agoraMs && !feitos[c.chave]);
  if (k < 0) return null;
  const alvo = cartoes[k];
  const antes = cartoes[k - 1];
  const ehTrajeto = antes && antes.itens.some((i) => (i.tipo === 'transporte' || i.tipo === 'voo') && i.duracao_min);
  if (!ehTrajeto) return { alvo };
  const trajetoMin = antes.itens.find((i) => i.duracao_min)!.duracao_min!;
  return { alvo, transporte: antes, trajetoMin, sairMs: alvo.inicio! - (trajetoMin + FOLGA_SAIR_MIN) * 60000 };
}
