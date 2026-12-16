import { useEffect, useState } from 'react';
import type { OpcaoGastro } from '../types';
import { lerEscondidos, lerPlaceIdsLocais } from './places';

/**
 * place_id do restaurante: o da planilha tem prioridade; senão o guardado neste aparelho.
 * `escondido` = a pessoa escondeu a galeria deste restaurante; `pronto` = já leu o que há guardado.
 */
export function usePlaceIdLocal(op: OpcaoGastro): { placeId?: string; escondido: boolean; pronto: boolean } {
  const [estado, setEstado] = useState<{ ids: Record<string, string>; esc: Record<string, true>; pronto: boolean }>({ ids: {}, esc: {}, pronto: false });
  useEffect(() => {
    const ler = () => void Promise.all([lerPlaceIdsLocais(), lerEscondidos()]).then(([ids, esc]) => setEstado({ ids, esc, pronto: true }));
    ler();
    window.addEventListener('place-ids', ler);
    return () => window.removeEventListener('place-ids', ler);
  }, []);
  return { placeId: op.place_id ?? estado.ids[op.id], escondido: !!estado.esc[op.id], pronto: estado.pronto };
}
