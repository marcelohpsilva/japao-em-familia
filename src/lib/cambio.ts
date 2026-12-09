// Câmbio único do app (item 2 do escopo): Roteiro → Financas 2.0 → fixo.
import { useStore } from './store';
import { escolherCambio, type Cambio } from './comparador';

export function useCambio(): Cambio {
  const { roteiro, financas } = useStore();
  return escolherCambio(roteiro?.viagem, financas);
}
