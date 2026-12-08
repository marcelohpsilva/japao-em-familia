// Cores das linhas de trem e metrô (V6 do guia visual, tabela 4.4). Só cor e nome: nenhum logotipo.

export interface CorLinha {
  fundo: string;
  texto: string;
}

/**
 * Só as cores confirmadas na fonte oficial. As marcadas "conferir" no guia
 * (JR Osaka Loop, JR Yumesaki, Kintetsu, Keio, Tokaido Shinkansen) entram depois de confirmadas.
 * Tozai usa texto escuro: com branco o contraste ficaria abaixo de 4,5:1.
 */
const CORES_LINHAS: [RegExp, CorLinha][] = [
  [/midosuji/, { fundo: '#E5171F', texto: '#FFFFFF' }],
  [/sakaisuji/, { fundo: '#814721', texto: '#FFFFFF' }],
  [/tozai/, { fundo: '#009BBF', texto: '#0F172A' }],
  [/ginza/, { fundo: '#FF9500', texto: '#0F172A' }],
  [/hibiya/, { fundo: '#64748B', texto: '#FFFFFF' }],
  [/yurakucho/, { fundo: '#C1A470', texto: '#0F172A' }],
];

function semAcento(s: string) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Procura palavras-chave em linha e codigo_linha. Sem correspondência: null (a etiqueta usa a cor do mundo). */
export function corDaLinha(...textos: (string | undefined)[]): CorLinha | null {
  const t = semAcento(textos.filter(Boolean).join(' '));
  if (!t) return null;
  for (const [re, cor] of CORES_LINHAS) if (re.test(t)) return cor;
  return null;
}
