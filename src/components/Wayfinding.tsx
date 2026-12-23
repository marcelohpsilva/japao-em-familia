// Wayfinding (item 5 do escopo + V6 do guia visual): linha com a cor real, saída da estação,
// baldeação e aviso. Só spans: pode ficar dentro do botão do cartão.
import type { Item } from '../types';
import { corDaLinha } from '../lib/linhas';
import { Icone } from './Icone';

/** Etiqueta da linha: borda, negrito e a cor oficial; sem cor conhecida, a cor do mundo. */
export function EtiquetaLinha({ item }: { item: Item }) {
  const texto = item.codigo_linha ?? item.linha;
  if (!texto) return null;
  const cor = corDaLinha(item.codigo_linha, item.linha);
  return (
    <span className="etiqueta-linha" style={cor ? { background: cor.fundo, color: cor.texto } : undefined}>
      {texto}
    </span>
  );
}

function temWayfinding(item: Item) {
  return !!(item.codigo_linha || item.saida_estacao || item.baldeacao_info);
}

/** Saída e baldeação, abaixo do título. */
export function Wayfinding({ item, comEtiqueta }: { item: Item; comEtiqueta: boolean }) {
  if (!temWayfinding(item)) return null;
  return (
    <span className="wayfinding">
      {(comEtiqueta && item.codigo_linha) || item.saida_estacao ? (
        <span className="wayfinding-linha1">
          {comEtiqueta && item.codigo_linha && <EtiquetaLinha item={item} />}
          {item.saida_estacao && (
            <span className="selo-saida">
              <b>SAÍDA:</b> {item.saida_estacao}
            </span>
          )}
        </span>
      ) : null}
      {item.baldeacao_info && (
        <span className="baldeacao">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="baldeacao-icone">
            <path d="M4 7 H17 M13 3 L17 7 L13 11 M20 17 H7 M11 13 L7 17 L11 21" />
          </svg>
          <span>
            <span className="sr-only">Baldeação: </span>
            {item.baldeacao_info}
          </span>
        </span>
      )}
    </span>
  );
}

/** Faixa curta de atenção (vale para qualquer tipo de item). */
export function FaixaAviso({ texto }: { texto?: string }) {
  if (!texto) return null;
  return (
    <span className="faixa-aviso">
      <Icone n="importante" t={16} /> <span className="sr-only">Atenção: </span>
      {texto}
    </span>
  );
}
