// Galeria "Fotos reais do lugar" (G9): só com internet, chave e place_id. Sem cache, com créditos.
import { useEffect, useState } from 'react';
import { usePlaceIdLocal } from '../lib/usePlaceIdLocal';
import type { OpcaoGastro } from '../types';
import { useStore } from '../lib/store';
import { fotosDoLugar, type FotoReal } from '../lib/places';

export function FotosReais({ op }: { op: OpcaoGastro }) {
  const { roteiro, online, fonte } = useStore();
  const chave = roteiro?.viagem.google_places_key;
  const placeId = usePlaceIdLocal(op);
  const [fotos, setFotos] = useState<FotoReal[] | null>(null);
  const ativo = !!chave && !!placeId && online && fonte !== null;

  useEffect(() => {
    if (!ativo) return;
    let vivo = true;
    setFotos(null);
    fotosDoLugar(chave!, placeId!).then(
      (f) => vivo && setFotos(f),
      () => vivo && setFotos([]),
    );
    return () => {
      vivo = false;
    };
  }, [ativo, chave, placeId]);

  // Offline, sem chave, sem place_id ou sem fotos: a galeria nem aparece.
  if (!ativo || !fotos || fotos.length === 0) return null;
  return (
    <section className="fotos-reais" aria-label="Fotos reais do lugar">
      <h3 className="gastro-pratos-titulo">Fotos reais do lugar</h3>
      <ul className="fotos-carrossel">
        {fotos.map((f, i) => (
          <li key={i}>
            <img src={f.url} alt={`Foto de ${op.nome}`} loading="lazy" referrerPolicy="no-referrer" />
            <small>
              Foto: {f.autorUri ? <a href={f.autorUri} target="_blank" rel="noreferrer">{f.autor}</a> : f.autor}
            </small>
          </li>
        ))}
      </ul>
      <p className="legenda google-credito">Fotos de usuários do <b>Google Maps</b></p>
    </section>
  );
}
