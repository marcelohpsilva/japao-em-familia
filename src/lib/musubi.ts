// V4: qual roupa e expressão o Musubi usa. Prioridade: alerta > feliz > roupa do contexto.
import type { Dia } from '../types';
import type { Roupa } from '../components/Musubi';

/** Alerta quando um item crítico começa em menos disso. */
export const ALERTA_MUSUBI_MIN = 30;
/** Quanto tempo o Musubi fica feliz depois de concluir um crítico. */
export const FELIZ_MS = 3000;

/** Roupa do dia: mala e passaporte nos dias de voo, dormindo depois das 22h (ou antes das 5h), capacete de samurai nos parques, chapéu de palha no Fuji. */
export function roupaDoDia(dia: Dia, horaDoDia: number, ehParque: boolean): Roupa {
  if (dia.mundo === 'voo') return 'viagem';
  if (horaDoDia >= 22 || horaDoDia < 5) return 'dormindo';
  if (ehParque) return 'parque';
  if (dia.mundo === 'fuji') return 'inverno';
  return 'padrao';
}
