// Ajustes → Fotos reais (Google): contador do mês e confirmação dos lugares (place_id).
import { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import { confirmarPlaceId, lerContador, lerPlaceIdsLocais, procurarPlaceId } from '../lib/places';
import { copiar } from '../lib/ui';

export function AjustesLugares() {
  const { roteiro, online } = useStore();
  const chave = roteiro?.viagem.google_places_key;
  const [n, setN] = useState(0);
  const [locais, setLocais] = useState<Record<string, string>>({});
  const [achados, setAchados] = useState<Record<string, string | null>>({});
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const ler = () => {
      void lerContador().then(setN);
      void lerPlaceIdsLocais().then(setLocais);
    };
    ler();
    window.addEventListener('fotos-contador', ler);
    window.addEventListener('place-ids', ler);
    return () => {
      window.removeEventListener('fotos-contador', ler);
      window.removeEventListener('place-ids', ler);
    };
  }, []);

  const semId = (roteiro?.gastronomia ?? []).filter((o) => !o.place_id && !locais[o.id] && o.ordem === 1);

  return (
    <section className="cartao-toy bloco">
      <h2 className="secao-titulo">Fotos reais dos restaurantes</h2>
      {!chave ? (
        <p>Desligado: falta a chave <code>google_places_key</code> na aba Viagem da planilha.</p>
      ) : (
        <>
          <p>
            Fotos carregadas neste mês: <b>{n}</b> <small>(contagem só neste aparelho)</small>
          </p>
          {semId.length > 0 && (
            <details>
              <summary>{semId.length} restaurantes recomendados sem <code>place_id</code> na planilha</summary>
              <p className="legenda" style={{ textAlign: 'left' }}>
                Procure, confira no Maps se é o lugar certo e confirme. Vale só neste aparelho; para valer em todos, copie o código para a coluna place_id.
              </p>
              <ul className="lugares-lista">
                {semId.map((o) => {
                  const id = achados[o.id];
                  return (
                    <li key={o.id}>
                      <b>{o.nome}</b> <small>{o.area}</small>
                      {id === undefined ? (
                        <button
                          type="button"
                          className="btn-mini"
                          disabled={!online}
                          onClick={() => {
                            setErro(null);
                            procurarPlaceId(chave, `${o.nome} ${o.area ?? ''} Japan`).then(
                              (r) => setAchados((a) => ({ ...a, [o.id]: r })),
                              () => setErro('Não deu para procurar agora.'),
                            );
                          }}
                        >
                          Procurar
                        </button>
                      ) : id === null ? (
                        <small> Nenhum resultado.</small>
                      ) : (
                        <span className="lugares-acoes">
                          <a className="btn-mini" href={`https://www.google.com/maps/place/?q=place_id:${id}`} target="_blank" rel="noreferrer">📍 Conferir no Maps</a>
                          <button type="button" className="btn-mini" onClick={() => void confirmarPlaceId(o.id, id)}>✓ Confirmar</button>
                          <button type="button" className="btn-mini" onClick={() => void copiar(id)}>📋 Copiar código</button>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {erro && <p role="alert">{erro}</p>}
            </details>
          )}
        </>
      )}
    </section>
  );
}
