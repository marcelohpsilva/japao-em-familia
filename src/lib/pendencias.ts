// Pendências: o que já passou do horário (ponto vermelho no ícone Mais).
import type { Roteiro } from '../types';
import { STATUS_PENDENTE } from './ui';
import { fusoDoItem } from './game';
import { zonedToEpoch } from './time';

/** Há pendência cujo horário já passou? Sem horário, vale até o fim do dia. */
export function temPendenciaAtrasada(roteiro: Roteiro, agoraMs: number): boolean {
  return roteiro.itens.some(
    (i) => STATUS_PENDENTE.has(i.status) && zonedToEpoch(i.data, i.hora_inicio ?? '23:59', fusoDoItem(i, roteiro)) < agoraMs,
  );
}
