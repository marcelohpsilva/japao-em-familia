// Item 13: checklist "Levar hoje" no topo do dia (caixas locais, sem moedas).
import { useState } from 'react';
import type { CoisaParaLevar } from '../lib/levar';
import { useStore } from '../lib/store';

export function LevarHoje({ coisas, titulo = 'Levar hoje' }: { coisas: CoisaParaLevar[]; titulo?: string }) {
  const { feitos, marcar } = useStore();
  const marcadas = coisas.filter((c) => feitos[c.chave]).length;
  const tudo = marcadas === coisas.length;
  const [aberta, setAberta] = useState(!tudo);
  if (!coisas.length) return null;
  return (
    <section className="levar" aria-label={titulo}>
      <button type="button" className="levar-topo" onClick={() => setAberta((v) => !v)} aria-expanded={aberta}>
        <span aria-hidden="true">🎒</span>
        <span className="levar-titulo">{titulo}</span>
        <span className="levar-conta">{tudo ? '✓ tudo na mochila' : `${marcadas} de ${coisas.length}`}</span>
        <span aria-hidden="true">{aberta ? '▲' : '▼'}</span>
      </button>
      {aberta && (
        <ul className="levar-lista">
          {coisas.map((c) => {
            const ok = !!feitos[c.chave];
            return (
              <li key={c.chave}>
                <label className={`levar-item ${ok ? 'ok' : ''}`}>
                  <input type="checkbox" checked={ok} onChange={() => marcar(c.chave, !ok)} />
                  <span>{c.texto}</span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
