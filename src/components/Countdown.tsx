import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import type { Roteiro } from '../types';
import { AVIAO_X0, FUJI_X } from '../cena/cenas';
import type { Motor } from '../cena/motor';
import { dateInTz, daysBetween, formatDuracao, TZ_JAPAO, zonedToEpoch } from '../lib/time';
import { horaDecimal } from '../lib/temas';
import { soltarConfete } from '../lib/fx';
import { som } from '../lib/som';
import { MusubiVivo } from './MusubiVivo';
import { Palco } from './Palco';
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
  'Onigiri, o bolinho de arroz, existe há mais de mil anos. Outro nome dele é omusubi.',
  'Cachorro japonês não faz "au au": faz "wan wan" (ワンワン).',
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

type EstadoVoo = 'parado' | 'puxando' | 'voando' | 'mar' | 'chegou';

/** Aviãozinho de papel: puxe para trás e solte. Quanto mais força, mais longe de Vancouver ele vai. */
function useAviaozinho(motor: React.RefObject<Motor | null>, reduzido: boolean) {
  const [estado, setEstado] = useState<EstadoVoo>('parado');
  const raf = useRef(0);
  const ini = useRef<{ x: number; y: number } | null>(null);
  const forca = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const lancar = (f: number) => {
    const m = motor.current;
    if (!m) return;
    const v = m.estado('aviaozinho').v;
    v.puxa = 0;
    const x0 = v.x ?? AVIAO_X0;
    const y0 = v.y ?? 262;
    const chega = f > 0.72;
    const x1 = chega ? FUJI_X : AVIAO_X0 + 150 + f * 560;
    const y1 = chega ? 214 : 372;
    const dur = reduzido ? 1 : 1500 + f * 2600;
    v.voa = 1;
    setEstado('voando');
    m.acompanhar(() => v.x);
    som((b) => b.voo());
    const t0 = performance.now();
    let antes = { x: x0, y: y0 };
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = 1 - (1 - k) ** 1.7;
      // uma volta no meio do caminho, se tiver força
      const volta = f > 0.5 ? Math.min(1, Math.max(0, (k - 0.35) / 0.3)) : 0;
      const a = volta * Math.PI * 2;
      const x = x0 + (x1 - x0) * e + Math.sin(a) * 44;
      const y = y0 + (y1 - y0) * k ** 2.4 - Math.sin(k * Math.PI) * (70 + f * 60) - (1 - Math.cos(a)) * 26;
      v.x = x;
      v.y = Math.max(96, y);
      v.ang = Math.atan2(v.y - antes.y, x - antes.x || 0.01);
      antes = { x, y: v.y };
      m.acordar();
      if (k < 1) {
        raf.current = requestAnimationFrame(passo);
        return;
      }
      const tx = m.naTela(3, x);
      if (chega) {
        m.solta(tx, v.y, 'papel', 40, ['#FFC42E', '#E2452B', '#FFFFFF', '#F47FA0']);
        soltarConfete(reduzido);
        som((b) => b.resultado(2, false));
      } else {
        m.solta(tx, 372, 'papel', 18, ['#FFFFFF', '#9BD3EA', '#4FA3D9']);
        som((b) => b.pouso(false, 0, 0.5));
      }
      setEstado(chega ? 'chegou' : 'mar');
      setTimeout(() => {
        // volta para casa: a câmera desliza de novo até Vancouver
        Object.assign(v, { x: AVIAO_X0, y: 262, ang: -0.16, voa: 0 });
        m.acompanhar(() => AVIAO_X0);
        setTimeout(() => m.acompanhar(null), 1400);
        setEstado('parado');
      }, chega ? 4200 : 2200);
    };
    raf.current = requestAnimationFrame(passo);
  };

  const mao = {
    onPointerDown(e: React.PointerEvent<HTMLElement>) {
      if (estado !== 'parado') return;
      e.currentTarget.setPointerCapture(e.pointerId);
      ini.current = { x: e.clientX, y: e.clientY };
      setEstado('puxando');
    },
    onPointerMove(e: React.PointerEvent) {
      const i = ini.current;
      const m = motor.current;
      if (!i || !m) return;
      const dx = Math.max(-96, Math.min(10, e.clientX - i.x));
      const dy = Math.max(-40, Math.min(50, e.clientY - i.y));
      forca.current = Math.min(1, Math.hypot(Math.min(0, dx), dy * 0.5) / 92);
      Object.assign(m.estado('aviaozinho').v, { x: AVIAO_X0 + dx, y: 262 + dy, ang: -0.16 - dy * 0.006, puxa: forca.current });
      m.acordar();
    },
    onPointerUp() {
      if (!ini.current) return;
      ini.current = null;
      // um toque simples também faz o avião voar até o Fuji
      lancar(forca.current < 0.06 ? 1 : forca.current);
      forca.current = 0;
    },
    onKeyDown(e: React.KeyboardEvent) {
      if ((e.key === 'Enter' || e.key === ' ') && estado === 'parado') lancar(1);
    },
  };
  return { estado, mao };
}

const relogio = (ms: number, tz: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms));

/** Saída para o aeroporto, no dia do embarque. */
export function CartaoEmbarque({ roteiro, agoraMs }: { roteiro: Roteiro; agoraMs: number }) {
  const { ajustes } = useStore();
  const v = roteiro.viagem;
  const saida = v.embarque_hora ? zonedToEpoch(v.embarque_data, v.embarque_hora, v.embarque_fuso) : null;
  const min = saida ? Math.round((saida - agoraMs) / 60000) : null;
  const festa = useRef(false);
  useEffect(() => {
    if (festa.current) return;
    festa.current = true;
    setTimeout(() => soltarConfete(ajustes.animReduzidas), 500);
  }, [ajustes.animReduzidas]);
  return (
    <section className="cartao-toy bloco embarque">
      <h2>É hoje!</h2>
      <p>
        {v.embarque_hora ? `Saída para o aeroporto às ${v.embarque_hora.replace(':', 'h')}` : 'Boa viagem!'}
        {min !== null && min > 0 && `, em ${formatDuracao(min)}`}.
      </p>
    </section>
  );
}

export function Countdown({ roteiro, agoraMs }: { roteiro: Roteiro; agoraMs: number }) {
  const { ajustes } = useStore();
  const v = roteiro.viagem;
  const hoje = dateInTz(agoraMs, v.embarque_fuso);
  const faltam = daysBetween(hoje, v.embarque_data);
  const motor = useRef<Motor | null>(null);
  const { estado, mao } = useAviaozinho(motor, ajustes.animReduzidas);
  const aviso = {
    parado: 'Puxe o aviãozinho para trás e solte',
    puxando: 'Solte!',
    voando: '',
    mar: 'Caiu no mar. Puxe com mais força!',
    chegou: 'Chegou ao Japão! 着いた！',
  }[estado];

  return (
    <Palco id="partida" hora={Math.max(5, horaDecimal(agoraMs, v.embarque_fuso))} onMotor={(m) => (motor.current = m)} className="palco-contagem">
      <header className="palco-titulo contagem-titulo">
        <h1 aria-label={`Faltam ${faltam} dias para o embarque`}>
          <motion.span key={faltam} className="contagem-numero" initial={{ scale: 0.4, rotate: -12, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }}>{faltam}</motion.span>
          <span>{faltam === 1 ? 'dia para o Japão' : 'dias para o Japão'}</span>
        </h1>
        <p>Vancouver {relogio(agoraMs, v.embarque_fuso)} · Japão {relogio(agoraMs, TZ_JAPAO)}</p>
      </header>
      <div className="aviaozinho-mao" role="button" tabIndex={0} aria-label="Lançar o aviãozinho de papel até o Japão" data-estado={estado} {...mao} onPointerCancel={mao.onPointerUp} />
      <p className="contagem-aviso" role="status">{aviso}</p>
      <MusubiVivo roupa="viagem" falas={[{ texto: fatoDoDia(hoje) }]} abertura={{ texto: fatoDoDia(hoje) }} />
    </Palco>
  );
}
