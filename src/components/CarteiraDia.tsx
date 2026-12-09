// Item 12: "Levar em dinheiro: ¥ X (C$ Y)" no topo do dia, com a lista expansível.
import { useState } from 'react';
import type { Carteira } from '../lib/carteira';
import { useCambio } from '../lib/cambio';
import { fmtCad, fmtIenes } from '../lib/comparador';
import { useUi } from '../lib/ui';

export function CarteiraDia({ carteira }: { carteira: Carteira }) {
  const [aberta, setAberta] = useState(false);
  const cambio = useCambio();
  const ui = useUi();
  const { total, linhas, semValor, ideias } = carteira;
  return (
    <section className="carteira" aria-label="Dinheiro em espécie do dia">
      <button type="button" className="carteira-topo" onClick={() => setAberta((v) => !v)} aria-expanded={aberta} disabled={!linhas.length}>
        <span aria-hidden="true">💴</span>
        <span className="carteira-texto">
          Levar em dinheiro: <b>{fmtIenes(total)}</b> {total > 0 && <small>({fmtCad(total, cambio)})</small>}
          {semValor > 0 && <span className="selo selo-pendente carteira-verificar">verificar valores</span>}
        </span>
        {linhas.length > 0 && <span aria-hidden="true">{aberta ? '▲' : '▼'}</span>}
      </button>
      {aberta && (
        <ul className="carteira-lista">
          {linhas.map((l) => (
            <li key={l.item.id}>
              <button type="button" onClick={() => ui.abrirItem(l.item)}>
                <span>{l.item.titulo}{l.grupo ? ' (maior opção)' : ''}</span>
                <b>{l.jpy !== undefined ? fmtIenes(l.jpy) : 'verificar valor'}</b>
              </button>
            </li>
          ))}
          {ideias > 0 && <li className="carteira-ideias">Se fizer as ideias do dia: + {fmtIenes(ideias)}</li>}
        </ul>
      )}
    </section>
  );
}
