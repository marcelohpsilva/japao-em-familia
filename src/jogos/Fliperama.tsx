// O fliperama do Musubi: abertura, partida, pausa e resultado de cada jogo.
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Icone } from '../components/Icone';
import { Miniatura } from '../components/Miniatura';
import { Musubi } from '../components/Musubi';
import { soltarConfete } from '../lib/fx';
import { guardarPartida, JOGOS, medalha, numero, ORDEM_JOGOS, useRecordes, type JogoId } from '../lib/jogos';
import { comecouPartida, som } from '../lib/som';
import { useStore } from '../lib/store';
import { dateInTz, agora, TZ_JAPAO } from '../lib/time';
import { Medalha } from './comum';
import Montanha from './Montanha';
import Placas, { ListaPlacas } from './Placas';
import { sementeDoDia } from './sorteio';
import Torre from './Torre';
import './jogos.css';

type Fase = 'menu' | 'abre' | 'joga' | 'fim' | 'lista';
interface Resultado { pontos: number; antes: number; resumo?: React.ReactNode }
const NOME_MEDALHA = ['', 'Bronze', 'Prata', 'Ouro'];

function FundoCena({ id, altura, className = '' }: { id: JogoId; altura?: number; className?: string }) {
  const f = JOGOS[id];
  const [t] = useState(() => ({ w: Math.min(560, window.innerWidth), h: altura ?? window.innerHeight }));
  return <span className={`jogo-cena ${className}`} aria-hidden="true"><Miniatura id={f.cena} hora={f.hora} w={t.w} h={t.h} /></span>;
}

/** As três medalhas, com quanto falta para cada uma. */
function Metas({ id, melhor }: { id: JogoId; melhor: number }) {
  const n = medalha(id, melhor);
  return (
    <ul className="jogo-metas" aria-label="Medalhas">
      {JOGOS[id].metas.map((m, i) => (
        <li key={m}>
          <Medalha nivel={(i + 1) as 1 | 2 | 3} t={38} apagada={n < i + 1} />
          <span>{numero(m)}{JOGOS[id].unidade === 'm' ? ' m' : ''}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Fliperama({ inicial, onFechar }: { inicial: JogoId | 'menu'; onFechar(): void }) {
  const { ajustes, setAjuste } = useStore();
  const recordes = useRecordes();
  const doMenu = inicial === 'menu';
  const [jogo, setJogo] = useState<JogoId | null>(doMenu ? null : inicial);
  const [fase, setFase] = useState<Fase>(doMenu ? 'menu' : 'abre');
  const [partida, setPartida] = useState(0);
  const [res, setRes] = useState<Resultado | null>(null);
  const [pausado, setPausado] = useState(false);
  const [semente] = useState(() => sementeDoDia(dateInTz(agora(), TZ_JAPAO)));
  const antes = useRef(0);
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const era = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    raiz.current?.focus();
    return () => {
      document.body.style.overflow = era;
    };
  }, []);
  // Guardou o celular no bolso ou trocou de app: a partida espera.
  useEffect(() => {
    if (fase !== 'joga') return;
    const h = () => document.visibilityState !== 'visible' && setPausado(true);
    const b = () => setPausado(true);
    document.addEventListener('visibilitychange', h);
    window.addEventListener('blur', b);
    return () => {
      document.removeEventListener('visibilitychange', h);
      window.removeEventListener('blur', b);
    };
  }, [fase]);

  useEffect(() => (fase === 'joga' && !pausado ? comecouPartida() : undefined), [fase, pausado]);

  const voltar = useCallback(() => {
    if (fase === 'lista') setFase('abre');
    else if (doMenu && fase !== 'menu') {
      setFase('menu');
      setJogo(null);
    } else onFechar();
  }, [fase, doMenu, onFechar]);
  // No Android, deslizar da borda da tela é "voltar", e nos jogos o dedo anda para os lados:
  // com partida correndo o gesto só pausa; parado, volta uma tela em vez de sair do app.
  const aoVoltar = useRef<() => boolean>(() => false);
  useEffect(() => {
    aoVoltar.current = () => {
      if (fase === 'joga' && !pausado) {
        setPausado(true);
        return true;
      }
      voltar();
      return fase === 'lista' || (doMenu && fase !== 'menu');
    };
  }, [fase, pausado, voltar, doMenu]);
  useEffect(() => {
    if (!/Android/i.test(navigator.userAgent)) return;
    const marcar = () => history.pushState({ jogo: true }, '');
    const h = () => {
      if (!history.state?.jogo && aoVoltar.current()) marcar();
    };
    const espera = setTimeout(marcar);
    window.addEventListener('popstate', h);
    return () => {
      clearTimeout(espera);
      window.removeEventListener('popstate', h);
      if (history.state?.jogo) history.back();
    };
  }, []);
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && voltar();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [voltar]);

  const jogar = () => {
    antes.current = recordes[jogo!]?.melhor ?? 0;
    setPausado(false);
    setRes(null);
    setPartida((p) => p + 1);
    setFase('joga');
    som((b) => b.largada(jogo!));
  };
  const fim = (pontos: number, resumo?: React.ReactNode) => {
    const melhorAntes = antes.current;
    setRes({ pontos, antes: melhorAntes, resumo });
    setFase('fim');
    void guardarPartida(jogo!, pontos);
    som((b) => b.resultado(medalha(jogo!, pontos), melhorAntes > 0 && pontos > melhorAntes));
    if (medalha(jogo!, pontos) > medalha(jogo!, melhorAntes)) soltarConfete(ajustes.animReduzidas);
  };

  const f = jogo && JOGOS[jogo];
  const melhor = jogo ? Math.max(recordes[jogo]?.melhor ?? 0, res?.pontos ?? 0) : 0;
  const un = f?.unidade === 'm' ? ' m' : '';
  const props = { pausado: pausado || fase !== 'joga', recorde: antes.current, onFim: fim };

  return (
    <div ref={raiz} className={`jogo jogo-fase-${fase}`} role="dialog" aria-modal="true" aria-label={f ? f.nome : 'Jogos do Musubi'} tabIndex={-1} onContextMenu={(e) => e.preventDefault()}>
      {fase === 'menu' && (
        <div className="jogo-rola">
          <header className="jogo-menu-topo">
            <h1>Jogos do Musubi</h1>
            <Musubi roupa="padrao" size={92} />
          </header>
          <ul className="jogo-lista">
            {ORDEM_JOGOS.map((id) => {
              const r = recordes[id];
              const n = r ? medalha(id, r.melhor) : 0;
              return (
                <li key={id}>
                  <button type="button" onClick={() => { setJogo(id); setFase('abre'); }}>
                    <FundoCena id={id} altura={210} />
                    <Musubi roupa={JOGOS[id].roupa} size={98} />
                    <span className="jogo-lista-texto">
                      <b>{JOGOS[id].nome}</b>
                      <small>{JOGOS[id].quando}</small>
                      <small>{r ? `Recorde: ${numero(r.melhor)}${JOGOS[id].unidade === 'm' ? ' m' : ''}` : 'Ainda não jogado'}</small>
                    </span>
                    {n > 0 && <Medalha nivel={n} t={36} />}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="legenda jogo-nota">Os recordes ficam só neste celular. As moedas do placar continuam valendo só pelo que vocês fazem na viagem.</p>
        </div>
      )}

      {f && fase === 'abre' && (
        <>
          <FundoCena id={jogo} className="jogo-cena-cheia" />
          <div className="jogo-abre">
            <Musubi roupa={f.roupa} size={164} />
            <div className="jogo-ficha">
              <h1>{f.nome}</h1>
              <p>{f.como}</p>
              <Metas id={jogo} melhor={melhor} />
              {melhor > 0 && <p className="jogo-recorde">Recorde deste celular: <b>{numero(melhor)}{un}</b></p>}
              <button type="button" className="btn btn-primario btn-grande" onClick={jogar}>Jogar</button>
              {jogo === 'placas' && <button type="button" className="btn" onClick={() => setFase('lista')}>Ver todas as placas</button>}
              {jogo === 'montanha' && <p className="legenda">A pista muda todo dia e é a mesma no celular de todos.</p>}
              {jogo === 'placas' && <p className="legenda">No trem, desligue o som ali em cima: no Japão, celular não faz barulho no vagão.</p>}
            </div>
          </div>
        </>
      )}

      {fase === 'lista' && (
        <div className="jogo-rola">
          <header className="jogo-menu-topo"><h1>Placas do Japão</h1><Musubi roupa="trem" size={84} /></header>
          <ListaPlacas />
        </div>
      )}

      {(fase === 'joga' || fase === 'fim') && (
        <div className="jogo-area" inert={fase === 'fim'}>
          {jogo === 'montanha' && <Montanha key={partida} {...props} semente={semente} />}
          {jogo === 'torre' && <Torre key={partida} {...props} />}
          {jogo === 'placas' && <Placas key={partida} {...props} />}
        </div>
      )}

      {fase === 'joga' && pausado && (
        <button type="button" className="jogo-pausa" onClick={() => setPausado(false)}>
          <Musubi pose="sleep" size={130} />
          <b>Pausa</b>
          <span>Toque para continuar</span>
        </button>
      )}

      <AnimatePresence>
        {fase === 'fim' && res && f && jogo && (
          <motion.div className="jogo-fim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
            <motion.div className="jogo-ficha jogo-resultado" initial={{ y: 60, scale: 0.92 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
              <Musubi roupa={f.roupa} livre expressao={medalha(jogo, res.pontos) || (res.antes > 0 && res.pontos > res.antes) ? 'feliz' : 'neutra'} size={132} />
              <Placar pontos={res.pontos} un={un} />
              <p className="jogo-resumo">{res.resumo}</p>
              {res.pontos > res.antes && res.antes > 0 && <span className="jogo-carimbo">Recorde!</span>}
              <Metas id={jogo} melhor={res.pontos} />
              <Falta id={jogo} pontos={res.pontos} />
              <button type="button" className="btn btn-primario btn-grande" onClick={jogar}>Jogar de novo</button>
              <button type="button" className="btn" onClick={voltar}>{doMenu ? 'Outros jogos' : 'Voltar para a viagem'}</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {fase !== 'menu' && fase !== 'lista' && (
        <button type="button" className="jogo-som" onClick={() => setAjuste('som', !ajustes.som)} aria-label={ajustes.som ? 'Desligar o som' : 'Ligar o som'}><Icone n={ajustes.som ? 'som' : 'mudo'} t={22} /></button>
      )}
      <button type="button" className="jogo-fechar" onClick={voltar} aria-label={doMenu && fase !== 'menu' ? 'Voltar aos jogos' : 'Fechar o jogo'}><Icone n="fechar" t={18} /></button>
    </div>
  );
}

function Falta({ id, pontos }: { id: JogoId; pontos: number }) {
  const n = medalha(id, pontos);
  if (n === 3) return <p className="jogo-recorde">Medalha de ouro. Não tem mais nada acima disso!</p>;
  const un = JOGOS[id].unidade === 'm' ? ' m' : ` ${JOGOS[id].unidade}`;
  const falta = JOGOS[id].metas[n] - pontos;
  return <p className="jogo-recorde">{n ? `${NOME_MEDALHA[n]}! ` : ''}{falta === 1 ? 'Falta' : 'Faltam'} {numero(falta)}{un} para {['o bronze', 'a prata', 'o ouro'][n]}.</p>;
}

/** Os pontos sobem contando, como num fliperama. */
function Placar({ pontos, un }: { pontos: number; un: string }) {
  const { ajustes } = useStore();
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (ajustes.animReduzidas) return;
    let raf = 0;
    const t0 = performance.now();
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / 900);
      if (el.current) el.current.textContent = numero(pontos * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [pontos, ajustes.animReduzidas]);
  return <h2 className="jogo-pontos" aria-label={`${numero(pontos)}${un || ' pontos'}`}><span ref={el}>{numero(pontos)}</span>{un}</h2>;
}
