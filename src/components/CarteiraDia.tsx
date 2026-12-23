// Item 12: dinheiro em espécie do dia, com a lista do que se paga assim.
import type { Carteira } from '../lib/carteira';
import { useCambio } from '../lib/cambio';
import { fmtCad, fmtIenes } from '../lib/comparador';
import { useUi } from '../lib/ui';

export function CarteiraDia({ carteira }: { carteira: Carteira }) {
  const cambio = useCambio();
  const ui = useUi();
  const { total, linhas, semValor, ideias } = carteira;
  return (
    <section className="carteira" aria-label="Dinheiro em espécie do dia">
      <p className="carteira-total">
        <b>{fmtIenes(total)}</b> {total > 0 && <small>{fmtCad(total, cambio)}</small>}
        {semValor > 0 && <span className="selo selo-pendente">verificar valores</span>}
      </p>
      {linhas.length === 0 && <p>Nada para pagar em dinheiro neste dia.</p>}
      <ul className="carteira-lista">
        {linhas.map((l) => (
          <li key={l.item.id}>
            <button type="button" onClick={() => ui.abrirItem(l.item)}>
              <span>{l.item.titulo}{l.grupo ? ' (maior opção)' : ''}</span>
              <b>{l.jpy !== undefined ? fmtIenes(l.jpy) : 'verificar valor'}</b>
            </button>
          </li>
        ))}
      </ul>
      {ideias > 0 && <p className="carteira-ideias">Se fizer as ideias do dia: + {fmtIenes(ideias)}</p>}
    </section>
  );
}
