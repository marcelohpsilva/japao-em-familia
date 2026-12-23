// Painel "Conferir no dia" (item 7 do escopo): o que está "a confirmar" hoje e nos próximos 2 dias,
// com o site oficial e o que verificar. Some sozinho quando o status muda na planilha (após sincronizar).
import type { Roteiro } from '../types';
import { useUi } from '../lib/ui';
import { addDays, formatDia } from '../lib/time';
import { Icone } from './Icone';

const QUANDO = ['Hoje', 'Amanhã', 'Depois de amanhã'];

export function ConferirNoDia({ roteiro, hoje }: { roteiro: Roteiro; hoje: string }) {
  const ui = useUi();
  const fim = addDays(hoje, 2);
  const itens = roteiro.itens
    .filter((i) => i.status === 'a_confirmar' && i.data >= hoje && i.data <= fim)
    .sort((a, b) => a.data.localeCompare(b.data) || (a.ordem ?? 0) - (b.ordem ?? 0));
  if (!itens.length) return null;

  return (
    <section className="cartao-toy bloco conferir" aria-labelledby="conferir-titulo">
      <h2 className="secao-titulo" id="conferir-titulo">
        <Icone n="lupa" /> Conferir no dia ({itens.length})
      </h2>
      <ul className="lista-conferir">
        {itens.map((i) => {
          const d = [hoje, addDays(hoje, 1), fim].indexOf(i.data);
          return (
            <li key={i.id}>
              <button type="button" className="conferir-item" onClick={() => ui.abrirItem(i)}>
                <span className="conferir-quando">{QUANDO[d] ?? formatDia(i.data)} · {formatDia(i.data)}</span>
                <span className="conferir-titulo">{i.titulo}</span>
                {i.notas && <span className="conferir-notas">{i.notas}</span>}
              </button>
              {i.link_oficial && (
                <a className="btn-mini" href={i.link_oficial} target="_blank" rel="noreferrer">
                  <Icone n="site" t={18} /> Site oficial
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
