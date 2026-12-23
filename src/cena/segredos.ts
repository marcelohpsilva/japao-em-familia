// Os segredos escondidos nos cenários: dois por lugar. Alguns só aparecem de dia, outros só à noite
// (é preciso arrastar o sol). O que foi achado fica só neste aparelho.
import type { Dia, Roteiro } from '../types';
import { parqueDoDia, type ParqueId } from '../lib/parques';
import { cena, type CenaId } from './cenas';

export interface Segredo {
  id: string;
  cena: CenaId;
  nome: string;
  jp: string;
  fato: string;
  dica: string;
}

export const SEGREDOS: Segredo[] = [
  { id: 'tsuru', cena: 'voo', nome: 'Tsuru de papel', jp: '鶴', fato: 'Diz a tradição que quem dobra mil tsurus tem um desejo realizado.', dica: 'Voa perto do avião.' },
  { id: 'baleia', cena: 'voo', nome: 'Baleia', jp: 'くじら', fato: 'No inverno, as baleias-jubarte visitam os mares de Okinawa.', dica: 'De dia, no mar.' },
  { id: 'gato-da-sorte', cena: 'osaka', nome: 'Gato da sorte', jp: '招き猫', fato: 'O maneki-neko chama boa sorte com a pata. Muitas lojas têm um na entrada.', dica: 'Acena perto das lojas.' },
  { id: 'polvo', cena: 'osaka', nome: 'Polvo do canal', jp: 'たこ', fato: 'O takoyaki, bolinho com polvo, nasceu em Osaka nos anos 1930.', dica: 'Só de noite, na água.' },
  { id: 'gachapon', cena: 'estudio', nome: 'Gachapon', jp: 'ガチャポン', fato: 'Máquina de cápsulas-surpresa: põe a moeda, gira e torce.', dica: 'Encostado num canto do parque.' },
  { id: 'tanuki', cena: 'estudio', nome: 'Tanuki', jp: 'たぬき', fato: 'No folclore, muda de forma e adora pregar peças.', dica: 'Só de noite, perto do globo.' },
  { id: 'tartaruga', cena: 'praia', nome: 'Tartaruga', jp: '亀', fato: 'Símbolo de vida longa: o ditado diz que ela vive dez mil anos.', dica: 'De dia, na areia.' },
  { id: 'lula', cena: 'praia', nome: 'Lula-vaga-lume', jp: 'ほたるいか', fato: 'Ela brilha azul de verdade e enche a baía de Toyama na primavera.', dica: 'Só de noite, no mar.' },
  { id: 'biscoito', cena: 'nara', nome: 'Biscoito de cervo', jp: '鹿せんべい', fato: 'Os cervos de Nara só devem comer o shika senbei, vendido no parque.', dica: 'De dia, com o cervo pequeno.' },
  { id: 'coruja', cena: 'nara', nome: 'Coruja', jp: 'ふくろう', fato: 'Fukurō soa como “sem sofrimento”, por isso é amuleto da sorte.', dica: 'Só de noite, num pinheiro.' },
  { id: 'koi', cena: 'luzes', nome: 'Carpa koi', jp: '鯉', fato: 'Na lenda, a carpa que sobe a cachoeira vira dragão.', dica: 'De dia, no lago.' },
  { id: 'vagalume', cena: 'luzes', nome: 'Vaga-lumes', jp: '蛍', fato: 'Ver vaga-lumes, os hotaru, é programa de começo de verão no Japão.', dica: 'Só de noite, entre as árvores.' },
  { id: 'falcao', cena: 'fuji', nome: 'Falcão', jp: '鷹', fato: 'Sonhar com o Fuji, um falcão ou uma berinjela no Ano-Novo dá sorte.', dica: 'De dia, voando ao lado do Fuji.' },
  { id: 'berinjela', cena: 'fuji', nome: 'Berinjela', jp: 'なす', fato: 'É o terceiro sonho da sorte do Ano-Novo, depois do Fuji e do falcão.', dica: 'No meio do capim.' },
  { id: 'daruma', cena: 'velocidade', nome: 'Daruma', jp: 'だるま', fato: 'Pinta-se um olho ao fazer o pedido e o outro quando ele se realiza.', dica: 'Perto da entrada do parque.' },
  { id: 'fantasma', cena: 'velocidade', nome: 'Yūrei', jp: '幽霊', fato: 'O fantasma japonês quase sempre é desenhado sem pés.', dica: 'Só de noite, atrás da entrada.' },
  { id: 'kappa', cena: 'porto', nome: 'Kappa', jp: 'かっぱ', fato: 'Espírito dos rios que adora pepino: daí o nome do sushi kappamaki.', dica: 'De dia, na água do porto.' },
  { id: 'umibozu', cena: 'porto', nome: 'Umibōzu', jp: '海坊主', fato: 'Na lenda, um vulto enorme que surge no mar calmo da noite.', dica: 'Só de noite, no fundo do porto.' },
  { id: 'teru-teru', cena: 'castelo', nome: 'Teru teru bōzu', jp: 'てるてる坊主', fato: 'Boneco de pano pendurado na janela para pedir tempo bom.', dica: 'De dia, pendurado numa árvore.' },
  { id: 'coelho-da-lua', cena: 'castelo', nome: 'Coelho da lua', jp: '月のうさぎ', fato: 'No Japão, as manchas da lua são um coelho socando mochi.', dica: 'Só de noite. Olhe para cima.' },
  { id: 'cao-fiel', cena: 'shibuya', nome: 'Cão fiel', jp: 'ハチ公', fato: 'Hachikō esperou o dono na estação de Shibuya por mais de nove anos.', dica: 'De dia, depois da faixa.' },
  { id: 'taxi', cena: 'shibuya', nome: 'Táxi', jp: 'タクシー', fato: 'A porta de trás abre e fecha sozinha: não puxe a maçaneta.', dica: 'Só de noite, na rua.' },
  { id: 'kokeshi', cena: 'mirante', nome: 'Kokeshi', jp: 'こけし', fato: 'Boneca de madeira sem braços nem pernas, do norte do Japão.', dica: 'No meio do jardim.' },
  { id: 'raposa', cena: 'mirante', nome: 'Raposa', jp: '狐', fato: 'A kitsune é a mensageira de Inari, divindade do arroz.', dica: 'Só de noite, no morro.' },
  { id: 'pinguim', cena: 'baia', nome: 'Pinguim fujão', jp: 'ペンギン', fato: 'Em 2012 um pinguim fugiu do aquário de Kasai e passou 82 dias na baía.', dica: 'De dia, na praia.' },
  { id: 'atum', cena: 'baia', nome: 'Atum', jp: 'まぐろ', fato: 'O atum nada a vida inteira sem parar: é assim que ele respira.', dica: 'Só de noite, no mar.' },
  { id: 'maquina', cena: 'toquio', nome: 'Máquina de bebidas', jp: '自動販売機', fato: 'São quase dois milhões delas no país. No inverno, tem café quente em lata.', dica: 'Na calçada.' },
  { id: 'batata', cena: 'toquio', nome: 'Carrinho de batata-doce', jp: '焼き芋', fato: 'A yaki-imo é vendida quentinha no inverno, em caminhões que tocam música.', dica: 'Só de noite, na calçada.' },
];

const POR_PARQUE: Partial<Record<ParqueId, CenaId>> = {
  usj: 'estudio', nagashima: 'praia', fujiq: 'velocidade', disneysea: 'porto', disneyland: 'castelo', yomiuriland: 'mirante',
};

/** Que cenário monta o palco de um dia: parque, palavra no título ou cidade. */
export function cenaDoDia(roteiro: Roteiro, dia: Dia): CenaId {
  const p = parqueDoDia(roteiro, dia);
  if (p && POR_PARQUE[p]) return POR_PARQUE[p]!;
  const t = dia.titulo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (dia.mundo === 'voo') return 'voo';
  if (/nara/.test(t)) return 'nara';
  if (/botanical|jardim/.test(t)) return 'luzes';
  if (/shibuya/.test(t)) return 'shibuya';
  if (/roda.?gigante|kasai|baia/.test(t)) return 'baia';
  if (dia.mundo === 'fuji') return 'fuji';
  return dia.mundo === 'osaka' ? 'osaka' : 'toquio';
}

export const cenaPronta = (roteiro: Roteiro, dia: Dia) => cena(cenaDoDia(roteiro, dia));
export const segredosDaCena = (id: CenaId) => SEGREDOS.filter((s) => s.cena === id);
