// Resumo "Onde comer" dentro da tela Hoje: uma linha por refeição e o botão que abre a folha do dia.
import { useMemo } from 'react';
import type { Roteiro } from '../types';
import { useStore } from '../lib/store';
import { useUi } from '../lib/ui';
import { blocosDoDia, diaDeParqueSemBlocos, FRASE_SEM_SUGESTAO, ICONE_REFEICAO, ROTULO_REFEICAO } from '../lib/gastronomia';

export function ComerNoDia({ roteiro, data }: { roteiro: Roteiro; data: string }) {
  const { feitos } = useStore();
  const ui = useUi();
  const blocos = useMemo(() => blocosDoDia(roteiro, data, feitos), [roteiro, data, feitos]);
  if (blocos.length === 0) {
    if (!diaDeParqueSemBlocos(roteiro, data)) return null;
    return (
      <section className="cartao-toy bloco comer-dia" aria-label="Onde comer">
        <h2 className="secao-titulo">🍜 Onde comer</h2>
        <p>{FRASE_SEM_SUGESTAO}</p>
      </section>
    );
  }
  return (
    <section className="cartao-toy bloco comer-dia" aria-label="Onde comer">
      <h2 className="secao-titulo">🍜 Onde comer</h2>
      <ul className="comer-linhas">
        {blocos.map((b) => (
          <li key={b.refeicao}>
            <span aria-hidden="true">{ICONE_REFEICAO[b.refeicao]}</span>
            <b>{ROTULO_REFEICAO[b.refeicao]}</b>
            {b.hora && <small>{b.hora}</small>}
            <span className="comer-estado">
              {b.estado === 'reservado' && b.reservado
                ? `Reservado: ${b.reservado.titulo}${b.reservado.hora_inicio ? ` às ${b.reservado.hora_inicio}` : ''}`
                : b.estado === 'comido'
                  ? 'Já comeram'
                  : `${b.opcoes.length} ${b.opcoes.length === 1 ? 'opção' : 'opções'}`}
            </span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn" onClick={() => ui.abrirComer(data)}>Ver sugestões do dia</button>
    </section>
  );
}
