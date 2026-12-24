// As placas que mais aparecem para quem visita o Japão, com leitura e significado.
import type { sorteio } from './sorteio';

export type Tema = 'estacao' | 'rua' | 'loja' | 'parque';
/** cor da placa de verdade */
export type Papel = 'amarela' | 'azul' | 'verde' | 'vermelha' | 'branca' | 'madeira';
export interface Placa { jp: string; romaji: string; pt: string; pergunta: string; tema: Tema; papel: Papel }

export const PLACAS: Placa[] = [
  // estação
  { jp: '出口', romaji: 'deguchi', pt: 'Saída', pergunta: 'Saída, sem dizer o lado', tema: 'estacao', papel: 'amarela' },
  { jp: '入口', romaji: 'iriguchi', pt: 'Entrada', pergunta: 'Por onde se entra?', tema: 'estacao', papel: 'verde' },
  { jp: '改札', romaji: 'kaisatsu', pt: 'Catracas', pergunta: 'Onde ficam as catracas?', tema: 'estacao', papel: 'branca' },
  { jp: 'きっぷ', romaji: 'kippu', pt: 'Bilhetes', pergunta: 'Preciso comprar o bilhete', tema: 'estacao', papel: 'verde' },
  { jp: 'のりば', romaji: 'noriba', pt: 'Local de embarque', pergunta: 'Onde se embarca?', tema: 'estacao', papel: 'azul' },
  { jp: '新幹線', romaji: 'shinkansen', pt: 'Trem-bala', pergunta: 'Vamos de trem-bala!', tema: 'estacao', papel: 'azul' },
  { jp: '各駅停車', romaji: 'kakueki teisha', pt: 'Para em todas as estações', pergunta: 'O trem que para em todas', tema: 'estacao', papel: 'branca' },
  { jp: '特急', romaji: 'tokkyū', pt: 'Expresso', pergunta: 'O trem expresso, que pula estações', tema: 'estacao', papel: 'vermelha' },
  { jp: '終電', romaji: 'shūden', pt: 'Último trem', pergunta: 'Que horas é o último trem?', tema: 'estacao', papel: 'vermelha' },
  { jp: '遅延', romaji: 'chien', pt: 'Atraso', pergunta: 'O trem está atrasado', tema: 'estacao', papel: 'vermelha' },
  { jp: '運休', romaji: 'unkyū', pt: 'Trem cancelado', pergunta: 'Neve! O trem foi cancelado', tema: 'estacao', papel: 'vermelha' },
  { jp: '北口', romaji: 'kitaguchi', pt: 'Saída norte', pergunta: 'Saída norte', tema: 'estacao', papel: 'amarela' },
  { jp: '南口', romaji: 'minamiguchi', pt: 'Saída sul', pergunta: 'Saída sul', tema: 'estacao', papel: 'amarela' },
  { jp: '東口', romaji: 'higashiguchi', pt: 'Saída leste', pergunta: 'Saída leste', tema: 'estacao', papel: 'amarela' },
  { jp: '西口', romaji: 'nishiguchi', pt: 'Saída oeste', pergunta: 'Saída oeste', tema: 'estacao', papel: 'amarela' },
  { jp: '空港', romaji: 'kūkō', pt: 'Aeroporto', pergunta: 'Vamos para o aeroporto', tema: 'estacao', papel: 'azul' },
  { jp: '地下鉄', romaji: 'chikatetsu', pt: 'Metrô', pergunta: 'Onde pego o metrô?', tema: 'estacao', papel: 'azul' },
  // rua
  { jp: 'お手洗い', romaji: 'otearai', pt: 'Banheiro', pergunta: 'Preciso de um banheiro!', tema: 'rua', papel: 'azul' },
  { jp: '女', romaji: 'onna', pt: 'Feminino', pergunta: 'Banheiro feminino', tema: 'rua', papel: 'vermelha' },
  { jp: '男', romaji: 'otoko', pt: 'Masculino', pergunta: 'Banheiro masculino', tema: 'rua', papel: 'azul' },
  { jp: '非常口', romaji: 'hijōguchi', pt: 'Saída de emergência', pergunta: 'Saída de emergência', tema: 'rua', papel: 'verde' },
  { jp: '押', romaji: 'osu', pt: 'Empurre', pergunta: 'A porta: é para empurrar', tema: 'rua', papel: 'branca' },
  { jp: '引', romaji: 'hiku', pt: 'Puxe', pergunta: 'A porta: é para puxar', tema: 'rua', papel: 'branca' },
  { jp: '右', romaji: 'migi', pt: 'Direita', pergunta: 'Vire à direita', tema: 'rua', papel: 'branca' },
  { jp: '左', romaji: 'hidari', pt: 'Esquerda', pergunta: 'Vire à esquerda', tema: 'rua', papel: 'branca' },
  { jp: '立入禁止', romaji: 'tachiiri kinshi', pt: 'Entrada proibida', pergunta: 'Não pode entrar aqui', tema: 'rua', papel: 'vermelha' },
  { jp: '禁煙', romaji: 'kin’en', pt: 'Proibido fumar', pergunta: 'Proibido fumar', tema: 'rua', papel: 'vermelha' },
  { jp: '注意', romaji: 'chūi', pt: 'Atenção', pergunta: 'Atenção, cuidado!', tema: 'rua', papel: 'amarela' },
  { jp: '故障中', romaji: 'koshōchū', pt: 'Com defeito', pergunta: 'A máquina está quebrada', tema: 'rua', papel: 'branca' },
  { jp: '交番', romaji: 'kōban', pt: 'Posto policial', pergunta: 'Preciso achar a polícia', tema: 'rua', papel: 'azul' },
  { jp: '薬', romaji: 'kusuri', pt: 'Remédio, farmácia', pergunta: 'Preciso de remédio', tema: 'rua', papel: 'vermelha' },
  { jp: '両替', romaji: 'ryōgae', pt: 'Troca de dinheiro', pergunta: 'Onde se troca dinheiro?', tema: 'rua', papel: 'azul' },
  // loja e restaurante
  { jp: '営業中', romaji: 'eigyōchū', pt: 'Aberto', pergunta: 'O restaurante está aberto', tema: 'loja', papel: 'madeira' },
  { jp: '準備中', romaji: 'junbichū', pt: 'Ainda fechado', pergunta: 'Ainda não abriu: estão preparando', tema: 'loja', papel: 'madeira' },
  { jp: '定休日', romaji: 'teikyūbi', pt: 'Dia de folga', pergunta: 'Hoje é a folga semanal da loja', tema: 'loja', papel: 'madeira' },
  { jp: '満席', romaji: 'manseki', pt: 'Lotado', pergunta: 'Não tem mais mesa', tema: 'loja', papel: 'madeira' },
  { jp: '予約', romaji: 'yoyaku', pt: 'Reserva', pergunta: 'Temos reserva', tema: 'loja', papel: 'branca' },
  { jp: '会計', romaji: 'kaikei', pt: 'Caixa, conta', pergunta: 'Onde se paga a conta?', tema: 'loja', papel: 'branca' },
  { jp: '免税', romaji: 'menzei', pt: 'Isento de imposto', pergunta: 'Loja tax-free', tema: 'loja', papel: 'vermelha' },
  { jp: '激辛', romaji: 'gekikara', pt: 'Muito apimentado', pergunta: 'Comida que arde demais', tema: 'loja', papel: 'vermelha' },
  { jp: '水', romaji: 'mizu', pt: 'Água', pergunta: 'Quero água', tema: 'loja', papel: 'azul' },
  { jp: '無料', romaji: 'muryō', pt: 'Grátis', pergunta: 'Oba, é de graça', tema: 'loja', papel: 'amarela' },
  // parque
  { jp: '最後尾', romaji: 'saikōbi', pt: 'Fim da fila', pergunta: 'Onde fica o fim da fila?', tema: 'parque', papel: 'vermelha' },
  { jp: '待ち時間', romaji: 'machijikan', pt: 'Tempo de espera', pergunta: 'Quanto tempo de fila?', tema: 'parque', papel: 'azul' },
  { jp: '身長制限', romaji: 'shinchō seigen', pt: 'Altura mínima', pergunta: 'Tem altura mínima para ir', tema: 'parque', papel: 'amarela' },
  { jp: '撮影禁止', romaji: 'satsuei kinshi', pt: 'Proibido fotografar', pergunta: 'Não pode tirar foto', tema: 'parque', papel: 'vermelha' },
  { jp: '案内所', romaji: 'annaijo', pt: 'Informações', pergunta: 'Balcão de informações', tema: 'parque', papel: 'azul' },
  { jp: '受付', romaji: 'uketsuke', pt: 'Recepção', pergunta: 'Onde é a recepção?', tema: 'parque', papel: 'branca' },
];
export const NOME_TEMA: Record<Tema, string> = { estacao: 'Na estação', rua: 'Na rua', loja: 'Loja e restaurante', parque: 'No parque' };

export interface Pergunta { certa: Placa; opcoes: Placa[] }

/** Dez perguntas: primeiro as que ainda não foram aprendidas. As erradas parecem com a certa conforme avança. */
export function montar(rnd: ReturnType<typeof sorteio>, sabe: Record<string, number>, n = 10): Pergunta[] {
  const embaralhar = <T,>(a: T[]) => {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
      const k = Math.floor(rnd() * (i + 1));
      [b[i], b[k]] = [b[k], b[i]];
    }
    return b;
  };
  const fila = embaralhar(PLACAS).sort((a, b) => Math.min(3, sabe[a.jp] ?? 0) - Math.min(3, sabe[b.jp] ?? 0));
  // sete que faltam aprender e três sorteadas entre as outras, para revisar
  const novas = fila.slice(0, n - 3);
  const revisao = embaralhar(fila.slice(n - 3)).slice(0, 3);
  return embaralhar([...novas, ...revisao]).map((certa, i) => {
    const outras = embaralhar(PLACAS.filter((p) => p.jp !== certa.jp));
    const parecida = (p: Placa) => (p.tema === certa.tema ? 1 : 0) + (p.jp.length === certa.jp.length ? 1 : 0) + ([...p.jp].some((c) => certa.jp.includes(c)) ? 1.5 : 0);
    const erradas = i < 3 ? outras.slice(0, 2) : [...outras.sort((a, b) => parecida(b) - parecida(a)).slice(0, 5)].sort(() => rnd() - 0.5).slice(0, 3);
    return { certa, opcoes: embaralhar([certa, ...erradas]) };
  });
}
