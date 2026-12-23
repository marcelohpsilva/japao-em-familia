// Folha do dia (G4): até 3 blocos de refeição, cada um com até 3 opções de restaurante.
import { useMemo } from 'react';
import type { OpcaoGastro, Roteiro } from '../types';
import { useStore } from '../lib/store';
import { blocosDoDia, diaDeParqueSemBlocos, FRASE_SEM_SUGESTAO, ICONE_REFEICAO, ROTULO_REFEICAO, type BlocoRefeicao } from '../lib/gastronomia';
import { formatDia } from '../lib/time';
import { Folha } from './Overlays';
import { OpcaoCompacta } from './GastroCartao';
import { useGastroAcoes } from '../lib/gastroAcoes';
import { Icone } from './Icone';

function Bloco({ bloco, data, onAbrir }: { bloco: BlocoRefeicao; data: string; onAbrir(op: OpcaoGastro): void }) {
  const a = useGastroAcoes();
  const titulo = (
    <h3 className="gastro-bloco-titulo">
      <Icone n={ICONE_REFEICAO[bloco.refeicao]} t={24} /> {ROTULO_REFEICAO[bloco.refeicao]}
      {bloco.hora && <small> · {bloco.hora}</small>}
    </h3>
  );
  if (bloco.estado === 'reservado' && bloco.reservado) {
    return (
      <section className="gastro-bloco gastro-bloco-resolvido">
        {titulo}
        <p className="gastro-reservado">
          <Icone n="feito" t={18} /> Reservado: <b>{bloco.reservado.titulo}</b>
          {bloco.reservado.hora_inicio ? ` às ${bloco.reservado.hora_inicio}` : ''}
        </p>
      </section>
    );
  }
  if (bloco.estado === 'comido') {
    return (
      <section className="gastro-bloco gastro-bloco-resolvido">
        {titulo}
        <p className="gastro-reservado">
          <Icone n="refeicao" t={18} /> {(() => {
            const op = bloco.opcoes.find((o) => o.id === bloco.comidoId);
            return op ? <>Comeram em <b>{op.nome}</b> (+{op.moedas} moedas)</> : 'Comeram em outro lugar (sem moedas)';
          })()}
        </p>
        <button type="button" className="btn-mini" onClick={() => a.desfazerComida(data, bloco.refeicao)}><Icone n="voltar" t={16} /> Desfazer</button>
      </section>
    );
  }
  return (
    <section className="gastro-bloco">
      {titulo}
      <ul className="gastro-lista">
        {bloco.opcoes.slice(0, 3).map((op) => (
          <OpcaoCompacta key={op.id} op={op} onAbrir={() => onAbrir(op)} escolhida={bloco.escolhidoId === op.id} />
        ))}
      </ul>
      <button type="button" className="btn-mini gastro-fora" onClick={() => a.comemosFora(data, bloco.refeicao)}>
        Comemos em outro lugar
      </button>
    </section>
  );
}

/** Conteúdo da folha do dia (usado dentro da Folha). */
export function ConteudoDoDia({ roteiro, data, onAbrir }: { roteiro: Roteiro; data: string; onAbrir(op: OpcaoGastro): void }) {
  const { feitos } = useStore();
  const blocos = useMemo(() => blocosDoDia(roteiro, data, feitos), [roteiro, data, feitos]);
  const dia = roteiro.dias.find((d) => d.data === data);
  return (
    <div className="gastro-dia">
      <h2 className="gastro-titulo">Onde comer</h2>
      <p className="gastro-sub">{formatDia(data)}{dia ? ` · ${dia.titulo}` : ''}</p>
      {blocos.length === 0 ? (
        <p className="gastro-vazio">{diaDeParqueSemBlocos(roteiro, data) ? FRASE_SEM_SUGESTAO : 'Sem sugestões de comida neste dia.'}</p>
      ) : (
        blocos.map((b) => <Bloco key={b.refeicao} bloco={b} data={data} onAbrir={onAbrir} />)
      )}
      <p className="legenda">Refeições dentro dos parques ficam no roteiro do dia.</p>
    </div>
  );
}

export function FolhaDoDia({ roteiro, data, onFechar, onAbrir }: { roteiro: Roteiro; data: string | null; onFechar(): void; onAbrir(op: OpcaoGastro): void }) {
  return (
    <Folha aberta={!!data} onFechar={onFechar} titulo="Onde comer">
      {data && <ConteudoDoDia roteiro={roteiro} data={data} onAbrir={onAbrir} />}
    </Folha>
  );
}
