// Comparador "Táxi × Transporte público" de um item do roteiro, e o câmbio único do app.
import type { Item, Viagem } from '../types';

/** Câmbio de reserva (ienes por 1 CAD), usado só quando a planilha não tem um válido. */
export const JPY_POR_CAD = 115.6;
/** Data da cotação acima (AAAA-MM-DD). */
export const DATA_COTACAO = '2026-12-04';

export interface Cambio {
  /** ienes por 1 CAD */
  jpyPorCad: number;
  fonte: 'roteiro' | 'financas' | 'fixo';
  /** AAAA-MM-DD, quando se sabe */
  data?: string;
}

export const CAMBIO_FIXO: Cambio = { jpyPorCad: JPY_POR_CAD, fonte: 'fixo', data: DATA_COTACAO };

/**
 * Um câmbio só para o app inteiro: chave cambio_jpy_cad da aba Viagem;
 * se vazia ou inválida, o da Financas 2.0; se não houver, o fixo acima.
 */
export function escolherCambio(viagem?: Viagem | null, financas?: { cambio?: number; lidoEm?: number } | null): Cambio {
  if (viagem?.cambio_jpy_cad) return { jpyPorCad: viagem.cambio_jpy_cad, fonte: 'roteiro', data: viagem.cambio_data };
  if (financas?.cambio && financas.cambio > 0) {
    const data = financas.lidoEm ? new Date(financas.lidoEm).toISOString().slice(0, 10) : undefined;
    return { jpyPorCad: financas.cambio, fonte: 'financas', data };
  }
  return CAMBIO_FIXO;
}

/** "Câmbio: C$ 1 = ¥ 115,6 (planilha Roteiro, 04/12/2026)." */
export function textoCambio(c: Cambio): string {
  const taxa = c.jpyPorCad.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const quando = c.data ? `, ${dataBr(c.data)}` : '';
  const origem =
    c.fonte === 'roteiro' ? `planilha Roteiro${quando}`
    : c.fonte === 'financas' ? `Financas 2.0${c.data ? `, lido em ${dataBr(c.data)}` : ''}`
    : `valor fixo de ${dataBr(c.data ?? DATA_COTACAO)}, sem câmbio na planilha`;
  return `Câmbio: C$ 1 = ¥ ${taxa} (${origem}).`;
}

export function temComparador(item: Item): boolean {
  return item.taxi_min !== undefined || item.publico_min !== undefined;
}

/** Ienes sem decimais, com separador de milhar. */
export function fmtIenes(n: number): string {
  return `¥ ${Math.round(n).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`;
}

/** Ienes → CAD, 2 casas, com separador de milhar. */
export function fmtCad(jpy: number, cambio: Cambio): string {
  const cad = Math.round((jpy / cambio.jpyPorCad) * 100) / 100;
  return `C$ ${cad.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function fmtIenesECad(jpy: number, cambio: Cambio): string {
  return `${fmtIenes(jpy)} (${fmtCad(jpy, cambio)})`;
}

/** "2026-12-04" → "04/12/2026" */
function dataBr(iso: string): string {
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

const NOME = { taxi: 'Táxi', publico: 'Ônibus/metrô' } as const;
type Lado = keyof typeof NOME;

/**
 * Frase de resumo, por exemplo "Táxi economiza 20 min e custa ¥ 3.000 (C$ 25,95) a mais."
 * Usa o que estiver preenchido; sem dados dos dois lados, devolve null.
 */
export function resumoComparador(item: Item, cambio: Cambio): string | null {
  const { taxi_min: tm, publico_min: pm, taxi_jpy: tj, publico_jpy: pj } = item;
  const temTempo = tm !== undefined && pm !== undefined;
  const temPreco = tj !== undefined && pj !== undefined;
  if (!temTempo && !temPreco) return null;

  const custo = (lado: Lado): string => {
    if (!temPreco) return '';
    const dif = lado === 'taxi' ? tj! - pj! : pj! - tj!;
    if (dif === 0) return 'pelo mesmo preço';
    return dif > 0 ? `custa ${fmtIenesECad(dif, cambio)} a mais` : `custa ${fmtIenesECad(-dif, cambio)} a menos`;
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
