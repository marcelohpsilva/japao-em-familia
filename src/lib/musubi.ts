// V4: qual roupa e expressão o Musubi usa. Prioridade: alerta > feliz > roupa do contexto.
import type { Dia, Item } from '../types';
import type { Roupa } from '../components/Art';

/** Alerta quando um item crítico começa em menos disso. */
export const ALERTA_MUSUBI_MIN = 30;
/** Quanto tempo o Musubi fica feliz depois de concluir um crítico. */
export const FELIZ_MS = 3000;

/** Roupa do dia: dormindo depois das 22h (ou antes das 5h), boné nos parques, cachecol no Fuji. */
export function roupaDoDia(dia: Dia, horaDoDia: number, ehParque: boolean): Roupa {
  if (horaDoDia >= 22 || horaDoDia < 5) return 'dormindo';
  if (ehParque) return 'parque';
  if (dia.mundo === 'fuji') return 'inverno';
  return 'padrao';
}

/** Versão de 24 px nos cartões: só onde a roupa diz algo (trem e refeição). */
export function roupaDoCartao(item: Item): Roupa | null {
  if (item.tipo === 'transporte') return 'trem';
  if (item.tipo === 'refeicao') return 'fome';
  return null;
}
