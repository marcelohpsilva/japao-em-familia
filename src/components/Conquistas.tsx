import { CONQUISTAS } from '../lib/conquistas';
import { useStore } from '../lib/store';
import { Icone } from './Icone';

/** Medalhas: coloridas quando ganhas, apagadas (com o "como ganhar") quando não. */
export function PainelConquistas({ titulo = true }: { titulo?: boolean }) {
  const { conquistas } = useStore();
  const n = CONQUISTAS.filter((c) => conquistas[c.id]).length;
  return (
    <section className="pagina-album">
      {titulo && <h2 className="secao-titulo">Conquistas <small>{n} de {CONQUISTAS.length}</small></h2>}
      <ul className="medalhas">
        {CONQUISTAS.map((c) => {
          const ganha = !!conquistas[c.id];
          return (
            <li key={c.id} className={ganha ? 'medalha ganha' : 'medalha'}>
              <span className="medalha-icone" aria-hidden="true"><Icone n={ganha ? c.icone : 'cadeado'} t={26} /></span>
              <span className="medalha-nome">{c.nome}</span>
              <span className="medalha-como">{ganha ? 'Conquistada!' : c.como}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
