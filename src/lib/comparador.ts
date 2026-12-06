// Comparador "Táxi × Transporte público" de um item do roteiro.
import type { Item } from '../types';

/** Câmbio usado no comparador: ienes por 1 dólar canadense. Mude só aqui. */
export const JPY_POR_CAD = 115.6;
/** Data da cotação acima (AAAA-MM-DD). */
export const DATA_COTACAO = '2026-12-04';

export function temComparador(item: Item): boolean {
  return item.taxi_min !== undefined || item.publico_min !== undefined;
}

/** Ienes sem decimais, com separador de milhar. */
export function fmtIenes(n: number): string {
  return `¥ ${Math.round(n).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`;
}

/** Ienes → CAD, 2 casas, com separador de milhar. */
export function fmtCad(jpy: number): string {
  const cad = Math.round((jpy / JPY_POR_CAD) * 100) / 100;
  return `C$ ${cad.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function fmtIenesECad(jpy: number): string {
  return `${fmtIenes(jpy)} (${fmtCad(jpy)})`;
}

/** "04/12/2026" */
export function dataCotacaoBr(): string {
  const [a, m, d] = DATA_COTACAO.split('-');
  return `${d}/${m}/${a}`;
}

const NOME = { taxi: 'Táxi', publico: 'Ônibus/metrô' } as const;
type Lado = keyof typeof NOME;

/**
 * Frase de resumo, por exemplo "Táxi economiza 20 min e custa ¥ 3.000 (C$ 25,95) a mais."
 * Usa o que estiver preenchido; sem dados dos dois lados, devolve null.
 */
export function resumoComparador(item: Item): string | null {
  const { taxi_min: tm, publico_min: pm, taxi_jpy: tj, publico_jpy: pj } = item;
  const temTempo = tm !== undefined && pm !== undefined;
  const temPreco = tj !== undefined && pj !== undefined;
  if (!temTempo && !temPreco) return null;

  const custo = (lado: Lado): string => {
    if (!temPreco) return '';
    const dif = lado === 'taxi' ? tj! - pj! : pj! - tj!;
    if (dif === 0) return 'pelo mesmo preço';
    return dif > 0 ? `custa ${fmtIenesECad(dif)} a mais` : `custa ${fmtIenesECad(-dif)} a menos`;
  };

  if (temTempo) {
    const dif = pm! - tm!; // > 0: táxi é mais rápido
    if (dif === 0) {
      if (!temPreco || tj === pj) return 'Os dois levam o mesmo tempo' + (temPreco ? ' e custam o mesmo.' : '.');
      const maisCaro: Lado = tj! > pj! ? 'taxi' : 'publico';
      return `Os dois levam o mesmo tempo; ${NOME[maisCaro].toLowerCase()} ${custo(maisCaro)}.`;
    }
    const rapido: Lado = dif > 0 ? 'taxi' : 'publico';
    const c = custo(rapido);
    return `${NOME[rapido]} economiza ${Math.abs(dif)} min${c ? ` e ${c}` : ''}.`;
  }

  // Só preços.
  if (tj === pj) return 'Os dois custam o mesmo.';
  return `${NOME.taxi} ${custo('taxi')}.`;
}
