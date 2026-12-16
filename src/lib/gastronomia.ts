// Gastronomia: blocos de refeição do dia, tipo do dia no mapa e textos de apoio.
// Só lê o que a aba Gastronomia e a aba Itens já trazem. Nada daqui grava na planilha.
import type { Dia, Item, OpcaoGastro, Refeicao, Roteiro } from '../types';

export const REFEICOES: Refeicao[] = ['padaria', 'almoco', 'janta'];

export const ROTULO_REFEICAO: Record<Refeicao, string> = {
  padaria: 'Padaria / Café',
  almoco: 'Almoço',
  janta: 'Jantar',
};

export const ICONE_REFEICAO: Record<Refeicao, string> = {
  padaria: '🥐',
  almoco: '🍜',
  janta: '🍱',
};

/** Chave local (aparelho) de "já comeram": usada pelo mapa e pela folha do dia. */
export const chaveComida = (data: string, refeicao: Refeicao) => `comi:${data}:${refeicao}`;

/** Período de uma refeição reservada na aba Itens, pela hora: <11h padaria, 11h–15h almoço, 15h–17h café da tarde, >17h jantar. */
export function refeicaoDoItem(item: Item): Refeicao | null {
  const h = item.hora_inicio ? Number(item.hora_inicio.slice(0, 2)) + Number(item.hora_inicio.slice(3, 5)) / 60 : null;
  if (h !== null) {
    if (h < 11) return 'padaria';
    if (h < 15) return 'almoco';
    if (h < 17) return 'padaria';
    return 'janta';
  }
  const t = item.titulo.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/jant/.test(t)) return 'janta';
  if (/almoc/.test(t)) return 'almoco';
  if (/cafe|padaria|lanche/.test(t)) return 'padaria';
  return null;
}

export type EstadoBloco = 'aberto' | 'reservado' | 'comido';

export interface BlocoRefeicao {
  refeicao: Refeicao;
  hora?: string;
  opcoes: OpcaoGastro[];
  estado: EstadoBloco;
  /** refeição já reservada na aba Itens (estado "reservado") */
  reservado?: Item;
}

/** Fim de ano: muitas casas fecham. Vale de 29/12 a 03/01. */
export function fimDeAno(data: string): boolean {
  return (data >= '2026-12-29' && data <= '2027-01-03');
}

const DICA_ABRE = 'Fim de ano: conferir se abre neste dia (muitas casas fecham de 29/12 a 03/01).';

/** Alerta que vai no cartão. No fim de ano sempre há o aviso de conferir se abre. */
export function alertaDaOpcao(op: OpcaoGastro): string | undefined {
  if (fimDeAno(op.data) && !/conferir/i.test(op.alerta ?? '')) {
    return op.alerta ? `${op.alerta} ${DICA_ABRE}` : DICA_ABRE;
  }
  return op.alerta;
}

/** A Julia e a Fernanda evitam pimenta: destaca quando o texto fala em pedir sem picante. */
export function pedirSemPicante(op: OpcaoGastro): boolean {
  const texto = [op.alerta, op.por_que, ...op.pratos.map((p) => p.desc)].filter(Boolean).join(' ');
  return /sem (pimenta|picante)|pedir (o )?(curry |prato )?suave|pedir.{0,20}suave|(picante|pimenta) ?['"‘’“”]?zero/i.test(texto);
}

/** Blocos de refeição de um dia (até 3), ordenados pela hora sugerida. */
export function blocosDoDia(roteiro: Roteiro, data: string, feitos: Record<string, number>): BlocoRefeicao[] {
  const doDia = (roteiro.gastronomia ?? []).filter((g) => g.data === data);
  const reservados = roteiro.itens.filter((i) => i.data === data && i.tipo === 'refeicao' && i.status === 'reservado');
  const blocos: BlocoRefeicao[] = [];
  for (const refeicao of REFEICOES) {
    const opcoes = doDia.filter((g) => g.refeicao === refeicao).sort((a, b) => a.ordem - b.ordem);
    if (!opcoes.length) continue;
    const reservado = reservados.find((i) => refeicaoDoItem(i) === refeicao);
    const estado: EstadoBloco = feitos[chaveComida(data, refeicao)] ? 'comido' : reservado ? 'reservado' : 'aberto';
    blocos.push({ refeicao, hora: opcoes.find((o) => o.hora)?.hora, opcoes, estado, reservado });
  }
  return blocos.sort((a, b) => (a.hora ?? '99').localeCompare(b.hora ?? '99'));
}

export type TipoNoMapa = 'livre' | 'parque' | 'deslocamento' | 'transito';

/** Tipo do dia vem dos dados: voo = trânsito; parque comprado; troca de hotel = deslocamento; o resto é livre. */
export function tipoNoMapa(roteiro: Roteiro, dia: Dia, anterior?: Dia): TipoNoMapa {
  if (dia.mundo === 'voo') return 'transito';
  if (roteiro.itens.some((i) => i.data === dia.data && i.tipo === 'parque' && i.status === 'comprado')) return 'parque';
  const hotel = (h: string) => h.trim().toLowerCase();
  if (anterior && anterior.mundo !== 'voo' && hotel(anterior.hotel) !== hotel(dia.hotel)) return 'deslocamento';
  return 'livre';
}

export interface PontoDoMapa {
  dia: Dia;
  tipo: TipoNoMapa;
  /** uma bolinha por refeição que tem sugestão neste dia */
  bolinhas: { refeicao: Refeicao; estado: EstadoBloco }[];
}

export function pontosDoMapa(roteiro: Roteiro, feitos: Record<string, number>): PontoDoMapa[] {
  return roteiro.dias.map((dia, i) => ({
    dia,
    tipo: tipoNoMapa(roteiro, dia, roteiro.dias[i - 1]),
    bolinhas: blocosDoDia(roteiro, dia.data, feitos).map((b) => ({ refeicao: b.refeicao, estado: b.estado })),
  }));
}

/** Existe alguma sugestão em qualquer dia? (esconde a aba quando a planilha ainda não tem a aba) */
export function temGastronomia(roteiro: Roteiro): boolean {
  return (roteiro.gastronomia?.length ?? 0) > 0;
}

export const FRASE_SEM_SUGESTAO = 'Hoje a comida é no parque ou já está reservada.';

/** Dia de parque sem nenhuma sugestão: a tela explica que a comida é no parque ou já está reservada. */
export function diaDeParqueSemBlocos(roteiro: Roteiro, data: string): boolean {
  const i = roteiro.dias.findIndex((d) => d.data === data);
  if (i < 0) return false;
  return tipoNoMapa(roteiro, roteiro.dias[i], roteiro.dias[i - 1]) === 'parque';
}
