// Formato do Roteiro, igual à seção 3.2 do escopo.

export type Mundo = 'osaka' | 'fuji' | 'toquio' | 'voo';
export type TipoDia = 'chegada' | 'parque' | 'passeio' | 'deslocamento' | 'volta' | 'voo';
export type StatusDia = 'comprado' | 'reservado' | 'a_confirmar' | 'a_planejar' | 'a_reservar';
export type TipoItem =
  | 'voo' | 'transporte' | 'atracao' | 'parque' | 'refeicao'
  | 'hotel' | 'servico' | 'compras' | 'livre';
export type StatusItem =
  | 'comprado' | 'reservado' | 'contratar_no_japao' | 'a_confirmar' | 'a_reservar' | 'ideia'
  /** atração fechada no dia: sai da linha do tempo e do jogo, aparece em "Fechado neste dia" */
  | 'fechado'
  /** some do app: o parse descarta a linha */
  | 'descartado';
export type ComoPagar = 'ic' | 'dinheiro' | 'cartao' | 'incluso' | 'ja_pago';

export interface Viagem {
  nome_viagem: string;
  embarque_data: string;
  embarque_hora: string;
  embarque_fuso: string;
  inicio_japao: string;
  fim_viagem: string;
  moeda_local: string;
  versao_export: string;
  /** Câmbio ienes por 1 CAD (chave cambio_jpy_cad; aceita "115,6" ou "115.6"). Vazio ou inválido = sem valor. */
  cambio_jpy_cad?: number;
  /** Data da cotação acima (chave cambio_data, opcional). */
  cambio_data?: string;
  /** Chave do Google Maps Platform (restrita ao endereço do app) para as fotos reais dos restaurantes. Vem da aba Viagem, nunca do repositório. */
  google_places_key?: string;
}

export interface Dia {
  data: string;
  mundo: Mundo;
  fase: number;
  titulo: string;
  tipo_dia: TipoDia;
  parque?: string;
  hotel: string;
  resumo: string;
  dica_do_dia?: string;
  status_dia: StatusDia;
}

export interface Item {
  id: string;
  /** posição da linha na aba Itens (a ordem lógica do dia) */
  ordem?: number;
  data: string;
  hora_inicio?: string;
  hora_fim?: string;
  fuso?: string;
  tipo: TipoItem;
  titulo: string;
  descricao?: string;
  local?: string;
  endereco_jp?: string;
  link_maps?: string;
  /** site oficial para conferir horário/funcionamento (abre fora do app) */
  link_oficial?: string;
  linha?: string;
  /** wayfinding: etiqueta da linha como aparece na placa (ex.: "Tozai T") */
  codigo_linha?: string;
  /** wayfinding: por onde sair da estação (selo amarelo "SAÍDA:") */
  saida_estacao?: string;
  /** wayfinding: onde e como trocar de linha */
  baldeacao_info?: string;
  /** o que levar para este item (vários separados por ";") */
  levar?: string;
  /** onde a família se reencontra se alguém se perder (itens de parque/atração) */
  ponto_encontro?: string;
  /** quando a ação acontece sem hora fixa: "entrada" = ao passar a catraca (banner no topo do dia) */
  gatilho?: string;
  /** faixa curta de atenção no cartão (qualquer tipo de item) */
  aviso?: string;
  de?: string;
  para?: string;
  duracao_min?: number;
  como_pagar?: ComoPagar;
  status: StatusItem;
  grupo_opcoes?: string;
  custo_previsto_jpy?: number;
  pago?: boolean;
  comprovante?: string;
  /** número/código pedido na chegada (texto livre; copiado exatamente como está) */
  codigo_reserva?: string;
  critico: boolean;
  lembrete_min?: number;
  notas?: string;
  /** tempo e meio de transporte até o próximo item do dia (texto livre) */
  deslocamento_proximo?: string;
  /** comparador Táxi × Transporte público (valores totais para 3 pessoas) */
  taxi_min?: number;
  taxi_jpy?: number;
  publico_min?: number;
  publico_jpy?: number;
  publico_rota?: string;
}

export interface Contato {
  nome: string;
  /** familia = telefones da família para o cartão "Se a gente se perder" */
  tipo: 'hotel' | 'emergencia' | 'transporte' | 'servico' | 'familia';
  telefone?: string;
  endereco_jp?: string;
  link_maps?: string;
  notas?: string;
}

/** Gastronomia: refeição do dia a que a sugestão pertence. */
export type Refeicao = 'padaria' | 'almoco' | 'janta';
export type StatusGastro = 'sugestao' | 'escolhido' | 'comido';

export interface PratoGastro {
  nome: string;
  desc?: string;
  /** título do artigo da Wikipédia usado para a foto ilustrativa */
  wiki?: string;
}

/** Uma linha da aba Gastronomia: uma opção de restaurante para uma refeição de um dia. */
export interface OpcaoGastro {
  id: string;
  data: string;
  refeicao: Refeicao;
  /** horário sugerido (HH:MM) */
  hora?: string;
  /** 1 = mais recomendado */
  ordem: number;
  moedas: number;
  nome: string;
  area?: string;
  cozinha?: string;
  por_que?: string;
  preco_pessoa_jpy?: number;
  nota?: string;
  reserva?: string;
  alerta?: string;
  link_maps?: string;
  pratos: PratoGastro[];
  fonte?: string;
  /** opções com o mesmo grupo se substituem (usado na escolha "Vamos aqui") */
  substitui_grupo?: string;
  status: StatusGastro;
  place_id?: string;
}

export interface Roteiro {
  viagem: Viagem;
  dias: Dia[];
  itens: Item[];
  contatos: Contato[];
  /** aba Gastronomia (opcional: roteiros antigos não têm) */
  gastronomia?: OpcaoGastro[];
  /** problemas achados na planilha e contornados pelo app */
  avisos?: string[];
}

export type Fonte = 'demo' | 'google';
