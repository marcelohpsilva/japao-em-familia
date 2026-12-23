// Item 11: assistente de Premier Access (07/01 e 08/01 no roteiro real).
import { useState } from 'react';
import type { Item } from '../types';
import { useStore } from '../lib/store';
import { useCambio } from '../lib/cambio';
import { fmtCad, fmtIenes } from '../lib/comparador';
import { chaveComprado, nomeAtracao, PESSOAS, REGRAS_PREMIER } from '../lib/premier';
import { useUi } from '../lib/ui';
import { Icone } from './Icone';

export function AssistentePremier({ atracoes, abertoInicial }: { atracoes: Item[]; abertoInicial: boolean }) {
  const { feitos, marcar } = useStore();
  const cambio = useCambio();
  const ui = useUi();
  const [aberto, setAberto] = useState(abertoInicial);
  const [regras, setRegras] = useState(false);

  const validas = atracoes.filter((a) => a.status !== 'fechado');
  const comprados = validas.filter((a) => feitos[chaveComprado(a)]).length;
  const total = validas.reduce((s, a) => s + (a.custo_previsto_jpy ?? 0), 0);
  const essenciais = validas.filter((a) => a.status !== 'ideia');
  const totalEssenciais = essenciais.reduce((s, a) => s + (a.custo_previsto_jpy ?? 0), 0);
  let n = 0;

  return (
    <section className="premier cartao-toy" aria-label="Assistente de Premier Access">
      <button type="button" className="premier-topo" onClick={() => setAberto((v) => !v)} aria-expanded={aberto}>
        <span className="premier-titulo"><Icone n="premier" t={22} /> Premier Access</span>
        <span className="premier-conta">{comprados} de {validas.length} comprados</span>
        <Icone n="baixo" t={18} className="seta" />
      </button>
      {aberto && (
        <>
          <ol className="premier-lista">
            {atracoes.map((a) => {
              const fechada = a.status === 'fechado';
              const opcional = a.status === 'ideia';
              const comprado = !!feitos[chaveComprado(a)];
              const preco = a.custo_previsto_jpy;
              return (
                <li key={a.id} className={`premier-linha ${fechada ? 'fechada' : ''} ${comprado ? 'comprado' : ''}`}>
                  <span className="premier-ordem" aria-hidden="true">{fechada ? <Icone n="fechar" t={14} /> : ++n}</span>
                  <div className="premier-info">
                    <button type="button" className="premier-nome" onClick={() => ui.abrirItem(a)}>
                      {nomeAtracao(a)}
                      {opcional && <span className="selo premier-opcional">opcional</span>}
                    </button>
                    {fechada ? (
                      <span className="premier-fechada">Fechada — não comprar</span>
                    ) : (
                      <span className="premier-precos">
                        {preco !== undefined ? (
                          <>
                            {fmtIenes(Math.round(preco / PESSOAS))} por pessoa · <b>{fmtIenes(preco)}</b> para {PESSOAS}
                          </>
                        ) : (
                          'preço a verificar'
                        )}
                      </span>
                    )}
                    {a.notas && !fechada && <span className="premier-porque">{a.notas}</span>}
                  </div>
                  {!fechada && (
                    <button
                      type="button"
                      className={`check ${comprado ? 'check-on' : ''}`}
                      onClick={() => marcar(chaveComprado(a), !comprado)}
                      aria-pressed={comprado}
                      aria-label={`${comprado ? 'Desmarcar' : 'Marcar'} comprado: ${nomeAtracao(a)}`}
                    >
                      <Icone n="feito" t={20} />
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
          {total > 0 && (
            <p className="premier-total">
              Total com todas: <b>{fmtIenes(total)}</b> ({fmtCad(total, cambio)})
              {totalEssenciais !== total && totalEssenciais > 0 && (
                <>
                  <br />Sem as opcionais: <b>{fmtIenes(totalEssenciais)}</b> ({fmtCad(totalEssenciais, cambio)})
                </>
              )}
            </p>
          )}
          <button type="button" className="recolhidos premier-regras-btn" onClick={() => setRegras((v) => !v)} aria-expanded={regras}>
            <Icone n="regras" /> <span>Regras</span> <Icone n="baixo" t={18} className="seta" />
          </button>
          {regras && (
            <ul className="premier-regras">
              {REGRAS_PREMIER.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
