// Pendências: o que já passou do horário (ponto vermelho no ícone Mais).
import type { Item, Roteiro } from '../types';
import { STATUS_PENDENTE } from './ui';
import { fusoDoItem } from './game';
import { zonedToEpoch } from './time';

/**
 * O que precisa ser resolvido antes da hora. Trecho de transporte pago na hora
 * (cartão IC, dinheiro) não é pendência: senão a lista vira ruído.
 */
export function ehPendencia(i: Item): boolean {
  return STATUS_PENDENTE.has(i.status) && !(i.status === 'contratar_no_japao' && i.tipo === 'transporte');
}

/** Há pendência cujo horário já passou? Sem horário, vale até o fim do dia. */
export function temPendenciaAtrasada(roteiro: Roteiro, agoraMs: number): boolean {
  return roteiro.itens.some(
    (i) => ehPendencia(i) && zonedToEpoch(i.data, i.hora_inicio ?? '23:59', fusoDoItem(i, roteiro)) < agoraMs,
  );
}
