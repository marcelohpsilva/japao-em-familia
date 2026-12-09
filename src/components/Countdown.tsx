import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import type { Roteiro } from '../types';
import { dateInTz, daysBetween, formatDuracao, zonedToEpoch } from '../lib/time';
import { CenaContagem, Musubi } from './Art';
import { soltarConfete } from '../lib/fx';
import { useStore } from '../lib/store';

/** Um fato do Japão por dia, até o embarque (lista fixa, sem dado pessoal). */
const FATOS_DO_JAPAO = [
  'No Japão os carros andam pela esquerda: na escada rolante, fica-se parado à esquerda (em Osaka, à direita!).',
  'Gorjeta não é costume no Japão. Deixar dinheiro na mesa pode até fazer o garçom correr atrás para devolver.',
  'Os trens-bala do Japão atrasam, em média, menos de 1 minuto por viagem.',
  'Lixeiras na rua são raras: o costume é levar um saquinho e jogar o lixo no hotel.',
  'Konbini (lojas de conveniência) abrem 24 h e vendem de onigiri quentinho a ingressos.',
  'No Ano-Novo (shōgatsu), as famílias visitam templos e santuários para o primeiro pedido do ano: hatsumōde.',
  'O Monte Fuji tem 3.776 m e é mais fácil de ver nas manhãs frias e secas de inverno.',
  'Falar alto ao telefone no trem é considerado falta de educação: o celular fica no "manner mode".',
  'Muitos banheiros japoneses têm assento aquecido, ducha e até som de água corrente.',
  'Onigiri, o bolinho de arroz igual ao Musubi, existe há mais de mil anos.',
  'No Japão a primeira escrita das crianças usa hiragana; depois vêm o katakana e os kanji.',
  'As máquinas de bebida (jidōhanbaiki) vendem bebida quente e gelada, até no inverno na rua.',
  'Tirar os sapatos ao entrar em casa, em alguns restaurantes e provadores é regra. Meias sem furo!',
  'Kairo são sachês que esquentam sozinhos: ótimos para pôr no bolso nos dias frios do Fuji.',
  'Shibuya tem um dos cruzamentos de pedestres mais movimentados do mundo.',
  '"Itadakimasu" se diz antes de comer, e "gochisōsama deshita" depois.',
  'Os cartões IC (como Suica e ICOCA) pagam trem, ônibus, máquina de bebida e konbini.',
  'Em janeiro, Tóquio costuma ter dias de sol e céu limpo, com máximas por volta de 10 °C.',
  'Os japoneses fazem fila organizada até para entrar no trem: há marcas no chão da plataforma.',
  'Osaka é chamada de "a cozinha do Japão": takoyaki e okonomiyaki nasceram por lá.',
];

/** Escolhe o fato pela data (muda uma vez por dia, igual em todos os celulares). */
function fatoDoDia(data: string): string {
  const [y, m, d] = data.split('-').map(Number);
  const n = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  return FATOS_DO_JAPAO[((n % FATOS_DO_JAPAO.length) + FATOS_DO_JAPAO.length) % FATOS_DO_JAPAO.length];
}

/** Número que "vira" como placar de fliperama. */
function Placar({ valor }: { valor: number }) {
  const digitos = String(valor).padStart(2, '0').split('');
  return (
    <span className="placar" aria-hidden="true">
      {digitos.map((d, i) => (
        <span className="placar-digito" key={i}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={d}
              initial={{ rotateX: -90, opacity: 0 }}
              animate={{ rotateX: 0, opacity: 1 }}
              exit={{ rotateX: 90, opacity: 0 }}
              transition={{ duration: 0.35 }}
            >
              {d}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

export function Countdown({ roteiro, agoraMs }: { roteiro: Roteiro; agoraMs: number }) {
  const { ajustes } = useStore();
  const v = roteiro.viagem;
  const hoje = dateInTz(agoraMs, v.embarque_fuso);
  const faltam = daysBetween(hoje, v.embarque_data);
  const ehHoje = faltam === 0;
  // Saída de casa: embarque_data + embarque_hora no fuso do embarque.
  const saida = v.embarque_hora ? zonedToEpoch(v.embarque_data, v.embarque_hora, v.embarque_fuso) : null;
  const minParaSair = saida ? Math.round((saida - agoraMs) / 60000) : null;
  const confetiFeito = useRef(false);

  useEffect(() => {
    if (ehHoje && !confetiFeito.current) {
      confetiFeito.current = true;
      setTimeout(() => soltarConfete(ajustes.animReduzidas), 400);
    }
  }, [ehHoje, ajustes.animReduzidas]);

  // Avião anda pela trilha nos últimos 60 dias.
  const progresso = ehHoje ? 1 : 1 - Math.min(faltam, 60) / 60;

  return (
    <section className="contagem cartao-toy" aria-live="polite">
      <CenaContagem progresso={progresso} />
      <div className="contagem-texto">
        {ehHoje ? (
          <>
            <p className="contagem-grande">É hoje!</p>
            <p className="contagem-sub">
              {v.embarque_hora ? `Saída para o aeroporto às ${v.embarque_hora.replace(':', 'h')}` : 'Boa viagem!'}
              {minParaSair !== null && minParaSair > 0 && ` · em ${formatDuracao(minParaSair)}`}
            </p>
          </>
        ) : (
          <>
            <p className="contagem-sub">Faltam</p>
            <p className="contagem-grande" aria-label={`Faltam ${faltam} dias para o embarque`}>
              <Placar valor={faltam} /> <span className="contagem-unidade">{faltam === 1 ? 'dia' : 'dias'}</span>
            </p>
            <p className="contagem-sub">para o embarque</p>
            <p className="contagem-fato">
              <span aria-hidden="true">🗾 </span>
              <b>Fato do Japão:</b> {fatoDoDia(hoje)}
            </p>
          </>
        )}
      </div>
      <Musubi pose={ehHoje ? 'jump' : 'idle'} roupa="viagem" size={84} className="contagem-mascote pula" />
    </section>
  );
}
