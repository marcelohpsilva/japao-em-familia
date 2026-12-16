// Ajustes → Fotos reais (Google): contador do mês, só neste aparelho.
import { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import { lerContador } from '../lib/places';

export function AjustesLugares() {
  const { roteiro } = useStore();
  const chave = roteiro?.viagem.google_places_key;
  const [n, setN] = useState(0);
  useEffect(() => {
    const ler = () => void lerContador().then(setN);
    ler();
    window.addEventListener('fotos-contador', ler);
    return () => window.removeEventListener('fotos-contador', ler);
  }, []);
  return (
    <section className="cartao-toy bloco">
      <h2 className="secao-titulo">Fotos reais dos restaurantes</h2>
      {!chave ? (
        <p>Desligado: falta a chave <code>google_places_key</code> na aba Viagem da planilha.</p>
      ) : (
        <p>
          Fotos carregadas neste mês: <b>{n}</b> <small>(contagem só neste aparelho)</small>
        </p>
      )}
    </section>
  );
}
