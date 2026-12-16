// Galeria "Fotos reais do lugar" (G9): só com internet e chave. Sem cache, com créditos.
// Sem place_id na planilha, o app procura sozinho (Text Search, só o campo id) e guarda no aparelho.
// Só a 1ª foto é baixada ao abrir; cada seguinte só quando a pessoa desliza até ela (cada foto conta na cota do Google).
import { useEffect, useRef, useState } from 'react';
import type { OpcaoGastro } from '../types';
import { useStore } from '../lib/store';
import { usePlaceIdLocal } from '../lib/usePlaceIdLocal';
import { confirmarPlaceId, contarFoto, cotaEsgotadaHoje, esconderLugar, fotosDoLugar, marcarCotaEsgotada, procurarPlaceId, type FotoReal } from '../lib/places';

export function FotosReais({ op }: { op: OpcaoGastro }) {
  const { roteiro, online } = useStore();
  const chave = roteiro?.viagem.google_places_key;
  const { placeId, escondido, pronto } = usePlaceIdLocal(op);
  const [fotos, setFotos] = useState<FotoReal[] | null>(null);
  const [cota, setCota] = useState(false);
  const [liberadas, setLiberadas] = useState(1); // quantas fotos (da 1ª em diante) já foram pedidas
  const [atual, setAtual] = useState(0);
  const contadas = useRef(new Set<number>());
  const procurando = useRef(false);

  useEffect(() => {
    void cotaEsgotadaHoje().then(setCota);
    const ler = () => void cotaEsgotadaHoje().then(setCota);
    window.addEventListener('places-cota', ler);
    return () => window.removeEventListener('places-cota', ler);
  }, []);

  const ligado = !!chave && online && pronto && !escondido && !cota;

  // Sem place_id: procura sozinho, pelo nome + área + "Japan", e guarda no aparelho.
  useEffect(() => {
    if (!ligado || placeId || procurando.current) return;
    procurando.current = true;
    procurarPlaceId(chave!, `${op.nome} ${op.area ?? ''} Japan`.replace(/\s+/g, ' ')).then(
      (id) => (id ? confirmarPlaceId(op.id, id) : undefined),
      () => undefined,
    ).finally(() => {
      procurando.current = false;
    });
  }, [ligado, placeId, chave, op.id, op.nome, op.area]);

  useEffect(() => {
    if (!ligado || !placeId) return;
    let vivo = true;
    setFotos(null);
    setLiberadas(1);
    setAtual(0);
    contadas.current = new Set();
    fotosDoLugar(chave!, placeId).then(
      (f) => vivo && setFotos(f),
      () => vivo && setFotos([]),
    );
    return () => {
      vivo = false;
    };
  }, [ligado, chave, placeId]);

  if (!ligado || !fotos || fotos.length === 0) return null;

  const aoDeslizar = (e: React.UIEvent<HTMLUListElement>) => {
    const el = e.currentTarget;
    const i = Math.min(fotos.length - 1, Math.round(el.scrollLeft / (el.firstElementChild as HTMLElement).offsetWidth));
    setAtual(i);
    setLiberadas((n) => Math.max(n, i + 1));
  };

  return (
    <section className="fotos-reais" aria-label="Fotos reais do lugar">
      <h3 className="gastro-pratos-titulo">Fotos reais do lugar</h3>
      <ul className="fotos-carrossel" onScroll={aoDeslizar}>
        {fotos.map((f, i) => (
          <li key={i}>
            {i < liberadas ? (
              <img
                src={f.url()}
                alt={`Foto ${i + 1} de ${op.nome}`}
                referrerPolicy="no-referrer"
                onLoad={() => {
                  if (!contadas.current.has(i)) {
                    contadas.current.add(i);
                    void contarFoto();
                  }
                }}
                onError={() => void marcarCotaEsgotada()} // limite do dia (ou rede): a galeria some em silêncio
              />
            ) : (
              <span className="foto-adiada" aria-hidden="true">Deslize para ver</span>
            )}
            <small>
              Foto: {f.autorUri ? <a href={f.autorUri} target="_blank" rel="noreferrer">{f.autor}</a> : f.autor}
            </small>
          </li>
        ))}
      </ul>
      <p className="foto-indicador" aria-live="polite">{atual + 1} de {fotos.length}</p>
      <p className="legenda google-credito">
        Fotos de usuários do <b>Google Maps</b> ·{' '}
        <button type="button" className="link-discreto" onClick={() => void esconderLugar(op.id)}>
          Fotos erradas? Esconder
        </button>
      </p>
    </section>
  );
}
