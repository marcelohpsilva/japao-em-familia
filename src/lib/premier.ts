// Item 11: assistente de Premier Access.
// As atrações vêm da planilha: itens do dia com gatilho = premier_access, na ordem das linhas.
// custo_previsto_jpy = preço para a família (3 pessoas), como no resto da planilha; notas = o porquê; status ideia = opcional; fechado = não comprar.
import type { Item, Roteiro } from '../types';

export const GATILHO_PREMIER = 'premier_access';
/** O passe é comprado para a família inteira. */
export const PESSOAS = 3;

export function ehPremier(i: Item): boolean {
  return i.gatilho === GATILHO_PREMIER;
}

export function premierDoDia(roteiro: Roteiro, data: string): Item[] {
  return roteiro.itens.filter((i) => i.data === data && ehPremier(i));
}

/** Título sem o prefixo "Premier Access:" (se houver). */
export function nomeAtracao(i: Item): string {
  return i.titulo.replace(/^premier\s*access\s*[:·—-]\s*/i, '').trim() || i.titulo;
}

/** Chave local de "comprado" (fica no aparelho, junto com os feitos, sem moedas). */
export function chaveComprado(i: Item): string {
  return `pa:${i.id}`;
}

/** Regras fixas (podem mudar: conferir no site oficial). */
export const REGRAS_PREMIER = [
  'Compra só no app oficial do parque, depois de passar a catraca.',
  'Um Premier Access por atração por dia.',
  'A próxima compra só fica liberada 1 hora depois da anterior.',
  'Esgota: comprar logo cedo, na ordem abaixo.',
  'O passe gratuito (Priority Pass) acabou em 31/08/2026.',
];
