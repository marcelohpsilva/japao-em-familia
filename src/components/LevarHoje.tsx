// Item 13: o que levar no dia (caixas locais, sem moedas).
import type { CoisaParaLevar } from '../lib/levar';
import { useStore } from '../lib/store';

export function LevarHoje({ coisas }: { coisas: CoisaParaLevar[] }) {
  const { feitos, marcar } = useStore();
  return (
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
  );
}
