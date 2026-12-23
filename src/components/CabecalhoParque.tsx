// Dias de parque: barra "atrações feitas X de Y" com os feitos locais.
import type { Cartao } from '../lib/game';

/** Barra "atrações feitas X de Y". Fechadas já ficam fora dos cartões. Sem atrações, conta os itens do dia. */
export function ProgressoParque({ cartoes, feitos }: { cartoes: Cartao[]; feitos: Record<string, number> }) {
  const atracoes = cartoes.filter((c) => c.itens.some((i) => i.tipo === 'atracao'));
  const base = atracoes.length ? atracoes : cartoes;
  const total = base.length;
  if (!total) return null;
  const feitosN = base.filter((c) => feitos[c.chave]).length;
  const rotulo = atracoes.length ? 'atrações feitas' : 'itens feitos';
  return (
    <div className="parque-progresso">
      <span className="parque-progresso-texto">{rotulo} {feitosN} de {total}</span>
      <div className="parque-barra" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={feitosN} aria-label={`${rotulo}: ${feitosN} de ${total}`}>
        <span style={{ width: `${(feitosN / total) * 100}%` }} />
      </div>
    </div>
  );
}
