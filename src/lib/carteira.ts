// Item 12: quanto iene levar em espécie no dia.
// Soma custo_previsto_jpy dos itens com como_pagar = dinheiro. Ignora incluso, ja_pago, cartao e ic.
// Item em dinheiro sem valor entra como "verificar valores" (nunca inventar número).
import type { Item } from '../types';
import type { Cartao } from './game';

export interface LinhaCarteira {
  item: Item;
  /** undefined = sem valor na planilha */
  jpy?: number;
  /** grupo "escolha uma opção": vale o maior valor em dinheiro entre as opções */
  grupo?: boolean;
}

export interface Carteira {
  total: number;
  linhas: LinhaCarteira[];
  semValor: number;
  /** ideias pagas em dinheiro (opcionais, fora do total) */
  ideias: number;
}

function emDinheiro(i: Item) {
  return i.como_pagar === 'dinheiro';
}

function linhasDe(cartoes: Cartao[]): LinhaCarteira[] {
  const linhas: LinhaCarteira[] = [];
  for (const c of cartoes) {
    const din = c.itens.filter(emDinheiro);
    if (!din.length) continue;
    if (c.itens.length > 1) {
      const comValor = din.filter((i) => i.custo_previsto_jpy !== undefined);
      const maior = comValor.sort((a, b) => b.custo_previsto_jpy! - a.custo_previsto_jpy!)[0];
      linhas.push({ item: maior ?? din[0], jpy: maior?.custo_previsto_jpy, grupo: true });
    } else {
      linhas.push({ item: c.principal, jpy: c.principal.custo_previsto_jpy });
    }
  }
  return linhas;
}

export function carteiraDoDia(cartoes: Cartao[], ideias: Cartao[]): Carteira {
  const linhas = linhasDe(cartoes);
  const total = linhas.reduce((s, l) => s + (l.jpy ?? 0), 0);
  const semValor = linhas.filter((l) => l.jpy === undefined).length;
  const extras = linhasDe(ideias).reduce((s, l) => s + (l.jpy ?? 0), 0);
  return { total, linhas, semValor, ideias: extras };
}
