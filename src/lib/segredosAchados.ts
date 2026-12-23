// Segredos achados nos cenários: guardados só neste aparelho (kv:segredos).
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from './db';

let achados: Record<string, number> = {};
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

void kvGet<Record<string, number>>('segredos').then((s) => {
  if (!s) return;
  achados = { ...s, ...achados };
  avisar();
});

/** Devolve true se é a primeira vez. */
export function acharSegredo(id: string): boolean {
  if (achados[id]) return false;
  achados = { ...achados, [id]: Date.now() };
  void kvSet('segredos', achados);
  avisar();
  return true;
}

export function useSegredos(): Record<string, number> {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => achados,
  );
}
