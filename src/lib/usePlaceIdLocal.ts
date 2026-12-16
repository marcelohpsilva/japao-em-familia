import { useEffect, useState } from 'react';
import type { OpcaoGastro } from '../types';
import { lerPlaceIdsLocais } from './places';

/** place_id da planilha ou, se faltar, o que foi confirmado neste aparelho. */
export function usePlaceIdLocal(op: OpcaoGastro): string | undefined {
  const [ids, setIds] = useState<Record<string, string>>({});
  useEffect(() => {
    const ler = () => void lerPlaceIdsLocais().then(setIds);
    ler();
    window.addEventListener('place-ids', ler);
    return () => window.removeEventListener('place-ids', ler);
  }, []);
  return op.place_id ?? ids[op.id];
}

