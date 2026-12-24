// Mini games do Musubi: o que é cada um, as medalhas e os recordes (só neste aparelho, em kv:jogos).
// Os jogos em si ficam em src/jogos e só são carregados quando alguém abre um.
import { useSyncExternalStore } from 'react';
import type { CenaId } from '../cena/cenas';
import type { Roupa } from '../components/Musubi';
import { kvGet, kvSet } from './db';

export type JogoId = 'montanha' | 'torre' | 'placas';

export interface FichaJogo {
  nome: string;
  /** onde jogar, em poucas palavras */
  quando: string;
  convite: string;
  como: string;
  roupa: Roupa;
  cena: CenaId;
  hora: number;
  unidade: string;
  /** pontos para bronze, prata e ouro */
  metas: [number, number, number];
}

export const JOGOS: Record<JogoId, FichaJogo> = {
  montanha: {
    nome: 'Montanha-russa', quando: 'Na fila do parque', convite: 'Fila comprida? Vem voar comigo!',
    como: 'Segure o dedo no trilho amarelo e solte no vermelho. Pouse numa descida para ganhar velocidade.',
    roupa: 'parque', cena: 'velocidade', hora: 10, unidade: 'm', metas: [2200, 2900, 3500],
  },
  torre: {
    nome: 'Torre de comida', quando: 'Esperando o pedido', convite: 'O pedido está demorando? Me ajuda a equilibrar!',
    como: 'Arraste para os lados e pegue os pratos com a cabeça. Movimento brusco derruba a pilha. Fuja da pimenta!',
    roupa: 'fome', cena: 'osaka', hora: 18.6, unidade: 'pontos', metas: [350, 800, 1400],
  },
  placas: {
    nome: 'Placas do Japão', quando: 'No trem ou no avião', convite: 'Viagem longa? Bora treinar as placas!',
    como: 'Leia o painel e toque na placa certa antes de o trem sair. São 10 perguntas, com palavras que vocês vão ver na rua.',
    roupa: 'trem', cena: 'toquio', hora: 9, unidade: 'pontos', metas: [700, 1000, 1250],
  },
};
export const ORDEM_JOGOS: JogoId[] = ['montanha', 'torre', 'placas'];

/** O jogo que combina com o que a família está fazendo. */
export const jogoDaRoupa = (r: Roupa): JogoId => (r === 'parque' ? 'montanha' : r === 'fome' ? 'torre' : 'placas');

export interface Recorde { melhor: number; vezes: number }
interface Guardado { recordes: Partial<Record<JogoId, Recorde>>; /** placa → acertos menos erros */ sabe: Record<string, number> }

let dados: Guardado = { recordes: {}, sabe: {} };
const ouvintes = new Set<() => void>();
const mudou = (d: Guardado) => {
  dados = d;
  ouvintes.forEach((f) => f());
};
const pronto = kvGet<Guardado>('jogos').then((g) => {
  if (g) mudou({ recordes: { ...g.recordes, ...dados.recordes }, sabe: { ...g.sabe, ...dados.sabe } });
});
const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};

export const useRecordes = () => useSyncExternalStore(assinar, () => dados.recordes);
export const oQueSabe = () => dados.sabe;

/** 0 = nenhuma, 1 = bronze, 2 = prata, 3 = ouro */
export function medalha(id: JogoId, pontos: number): 0 | 1 | 2 | 3 {
  const [b, p, o] = JOGOS[id].metas;
  return pontos >= o ? 3 : pontos >= p ? 2 : pontos >= b ? 1 : 0;
}

/** Guarda a partida e diz qual era o recorde antes dela. */
export async function guardarPartida(id: JogoId, pontos: number): Promise<number> {
  await pronto;
  const r = dados.recordes[id] ?? { melhor: 0, vezes: 0 };
  mudou({ ...dados, recordes: { ...dados.recordes, [id]: { melhor: Math.max(r.melhor, pontos), vezes: r.vezes + 1 } } });
  void kvSet('jogos', dados);
  return r.melhor;
}

export function aprender(placa: string, acertou: boolean) {
  const v = Math.max(-3, Math.min(5, (dados.sabe[placa] ?? 0) + (acertou ? 1 : -2)));
  mudou({ ...dados, sabe: { ...dados.sabe, [placa]: v } });
  void kvSet('jogos', dados);
}

export const numero = (n: number) => Math.round(n).toLocaleString('pt-BR');
