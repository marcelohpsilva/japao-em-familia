// O álbum da viagem: carimbos dos dias, segredos achados nos cenários e conquistas.
import { useState } from 'react';
import type { Roteiro } from '../types';
import { cenaDoDia, SEGREDOS, type Segredo } from '../cena/segredos';
import { faseConcluida } from '../lib/conquistas';
import { useSegredos } from '../lib/segredosAchados';
import { useStore } from '../lib/store';
import { Carimbo } from './Carimbo';
import { PainelConquistas } from './Conquistas';
import { Icone } from './Icone';
import { RetratoSegredo } from './Miniatura';
import { Folha } from './Overlays';

export function PaginaDeCarimbos({ roteiro, abrirDia }: { roteiro: Roteiro; abrirDia?(d: string): void }) {
  const { feitos } = useStore();
  const n = roteiro.dias.filter((d) => faseConcluida(roteiro, d, feitos)).length;
  return (
    <section className="pagina-album">
      <h2>Carimbos <small>{n} de {roteiro.dias.length}</small></h2>
      {n === 0 && <p>Conclua os itens importantes de um dia para carimbar a página dele, como nas estações de trem do Japão.</p>}
      <ul className="grade-carimbos">
        {roteiro.dias.map((d) => {
          const ok = faseConcluida(roteiro, d, feitos);
          return (
            <li key={d.data}>
              <button type="button" onClick={() => abrirDia?.(d.data)} disabled={!abrirDia} aria-label={`${d.titulo}${ok ? ', carimbado' : ', sem carimbo'}`}>
                {ok ? <Carimbo cena={cenaDoDia(roteiro, d)} mundo={d.mundo} data={d.data} nome={d.titulo} size={96} /> : (
                  <span className="sem-carimbo"><b>{Number(d.data.slice(8, 10))}</b>{['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][Number(d.data.slice(5, 7)) - 1]}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function PaginaDeSegredos() {
  const achados = useSegredos();
  const [aberto, setAberto] = useState<Segredo | null>(null);
  const n = SEGREDOS.filter((s) => achados[s.id]).length;
  return (
    <section className="pagina-album">
      <h2>Segredos <small>{n} de {SEGREDOS.length}</small></h2>
      <p>Estão escondidos nos cenários dos dias. Alguns só aparecem de dia, outros só à noite: arraste o sol para procurar.</p>
      <ul className="grade-segredos">
        {SEGREDOS.map((s) => (
          <li key={s.id}>
            <button type="button" className={achados[s.id] ? 'achado' : ''} onClick={() => setAberto(s)} aria-label={achados[s.id] ? s.nome : 'Segredo por achar: ver a pista'}>
              {achados[s.id] ? <RetratoSegredo cenaId={s.cena} id={s.id} lado={72} /> : <span aria-hidden="true">?</span>}
            </button>
          </li>
        ))}
      </ul>
      <Folha aberta={!!aberto} onFechar={() => setAberto(null)} titulo="Segredo">
        {aberto && (achados[aberto.id] ? (
          <div className="segredo-ficha">
            <span className="segredo-retrato"><RetratoSegredo cenaId={aberto.cena} id={aberto.id} lado={150} /></span>
            <h2>{aberto.nome}</h2>
            <p lang="ja" className="segredo-jp">{aberto.jp}</p>
            <p>{aberto.fato}</p>
          </div>
        ) : (
          <div className="segredo-ficha">
            <span className="segredo-retrato por-achar" aria-hidden="true">?</span>
            <h2>Ainda escondido</h2>
            <p>Pista: {aberto.dica}</p>
          </div>
        ))}
      </Folha>
    </section>
  );
}

export function Album({ roteiro, abrirDia }: { roteiro: Roteiro; abrirDia(d: string): void }) {
  return (
    <div className="album">
      <header className="tela-topo"><h1><Icone n="album" t={30} /> Álbum</h1></header>
      <PaginaDeCarimbos roteiro={roteiro} abrirDia={abrirDia} />
      <PaginaDeSegredos />
      <PainelConquistas />
    </div>
  );
}
