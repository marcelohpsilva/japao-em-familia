// Gasto rápido em ienes. Fica numa fila no aparelho e vai para a aba Lancamentos da
// Financas 2.0 quando há internet. O código único na coluna Arquivo impede duplicar.
import { kvGet, kvSet } from './db';
import { acrescentarLancamentos } from './google';

/** Só o que o banco NÃO importa sozinho: cartão de crédito chega por SMS/CSV. */
export const FORMAS = { dinheiro: 'MANUAL', wise: 'MH-WISE-CAD' } as const;
export type Forma = keyof typeof FORMAS;

export const CATEGORIAS = [
  ['Viagem: Alimentação', 'Comida', 'refeicao'],
  ['Viagem: Transporte', 'Transporte', 'transporte'],
  ['Viagem: Compras', 'Compras', 'compras'],
  ['Viagem: Ingressos', 'Ingressos', 'ingresso'],
  ['Viagem: Taxas', 'Taxas', 'documento'],
] as const;

export interface Gasto {
  uid: string;
  /** AAAA-MM-DD no Japão */
  data: string;
  ienes: number;
  cambio: number;
  natureza: string;
  forma: Forma;
  descricao: string;
  quem?: string;
}

export function valorCad(g: Gasto): number {
  return Math.round((g.ienes / g.cambio) * 100) / 100;
}

export const marca = (g: Gasto) => `Japão App ${g.uid}`;

const serial = (iso: string) => (Date.parse(`${iso}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86400000;

const PROCURA = (col: string) => `=IFERROR(INDEX(Naturezas!$${col}:$${col};MATCH(INDEX($H:$H;ROW());Naturezas!$A:$A;0));"?")`;

/** Valores de uma linha, por nome de coluna. Número = serial/valor; texto começando em "=" = fórmula. */
export function linhaDoGasto(g: Gasto, id: string): Record<string, string | number> {
  const conta = FORMAS[g.forma];
  const valor = -valorCad(g);
  return {
    ID: id,
    Data: serial(g.data),
    'Mês': '=DATE(YEAR(INDEX($B:$B;ROW()));MONTH(INDEX($B:$B;ROW()));1)',
    Conta: conta,
    'Descrição original': g.descricao,
    'Descrição': g.descricao,
    'Valor (CAD)': valor,
    Natureza: g.natureza,
    Grupo: PROCURA('B'),
    Tipo: PROCURA('C'),
    'Extraordinário': 'Sim',
    Projeto: 'Japão 2026',
    Origem: 'App',
    Status: 'OK',
    Arquivo: marca(g),
    Chave: `${conta}|${g.data}|${valor.toFixed(2)}|${g.uid}`,
    Notas: `¥ ${g.ienes} · câmbio ${g.cambio} ¥/CAD · ${g.forma}${g.quem ? ` · ${g.quem}` : ''}`,
  };
}

let envio: Promise<void> | null = null;

/** Envia até a fila esvaziar, um envio por vez: o que entrar durante um envio vai na volta seguinte. */
export function enviarFila(token: string): Promise<void> {
  envio ??= (async () => {
    for (;;) {
      const fila = (await kvGet<Gasto[]>('filaGastos')) ?? [];
      if (!fila.length) return;
      await acrescentarLancamentos(token, fila);
      const enviados = new Set(fila.map((g) => g.uid));
      const restantes = (await kvGet<Gasto[]>('filaGastos')) ?? [];
      await kvSet('filaGastos', restantes.filter((g) => !enviados.has(g.uid)));
    }
  })().finally(() => {
    envio = null;
  });
  return envio;
}
