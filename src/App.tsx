import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Dia, Item, OpcaoGastro } from './types';
import { useStore } from './lib/store';
import { useAgora, haQuanto } from './lib/hooks';
import { kvGet, kvSet } from './lib/db';
import { dateInTz, simulando, TZ_JAPAO } from './lib/time';
import { conquistasGanhas, CONQUISTAS } from './lib/conquistas';
import { soltarConfete } from './lib/fx';
import type { Acao } from './lib/financas';
import { AcaoSheet } from './components/Acoes';
import { FinancasTela } from './components/FinancasTela';
import { GastoRapido } from './components/GastoRapido';
import { totalMoedas } from './lib/game';
import { ceuPorHora, fusoDoDia, horaDecimal, mundoDoDia, temaAtivo } from './lib/temas';
import { UiCtx, type Ui } from './lib/ui';
import { Moeda, Musubi } from './components/Art';
import { Comprovante, ItemSheet, StageIntro, Taxi } from './components/Overlays';
import { GastroMapa } from './components/GastroMapa';
import { FolhaDoDia } from './components/GastroFolha';
import { CartaoRestaurante } from './components/GastroCartao';
import { Termos } from './components/Termos';
import { Mais, type DestinoMais } from './components/Mais';
import { temPendenciaAtrasada } from './lib/pendencias';
import { comEscolhas } from './lib/gastronomia';
import { Ajustes, Contatos, Entrada, etapaAtual, Hoje, Agenda, Pendencias, SemAcesso } from './components/Screens';

type Aba = 'hoje' | 'agenda' | 'gastronomia' | 'mais' | DestinoMais;

const SUBTELAS_MAIS: Aba[] = ['pendencias', 'financas', 'contatos', 'termos', 'ajustes'];

interface MoedaVoando {
  id: number;
  x: number;
  y: number;
  pontos: number;
}

export default function App() {
  const s = useStore();
  const agoraMs = useAgora();
  const [aba, setAba] = useState<Aba>('hoje');
  const [dataEscolhida, setDataEscolhida] = useState<string | null>(null);
  const [item, setItem] = useState<Item | null>(null);
  const [taxi, setTaxi] = useState<{ titulo: string; endereco_jp?: string; local?: string } | null>(null);
  const [comprovante, setComprovante] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [intro, setIntro] = useState<Dia | null>(null);
  const [acao, setAcao] = useState<Acao | null>(null);
  const [comerData, setComerData] = useState<string | null>(null);
  const [restaurante, setRestaurante] = useState<OpcaoGastro | null>(null);
  const [voando, setVoando] = useState<MoedaVoando[]>([]);
  const placarRef = useRef<HTMLSpanElement>(null);
  const introMostrada = useRef<string | null>(null);

  const reduzido = s.ajustes.animReduzidas;
  useEffect(() => {
    if (aba === 'financas' && !s.financas) setAba('hoje');
  }, [aba, s.financas]);

  // V2: abertura de fase uma vez por dia, por aparelho (guardado em kv:vinhetas).
  // Também dispara se o dia virar com o app aberto.
  const dataDaFase = s.roteiro ? (() => { const e = etapaAtual(s.roteiro, agoraMs); return e.tipo === 'durante' ? e.data : null; })() : null;
  useEffect(() => {
    if (!s.roteiro || !s.pronto || !dataDaFase || introMostrada.current === dataDaFase) return;
    introMostrada.current = dataDaFase;
    const dia = s.roteiro.dias.find((d) => d.data === dataDaFase);
    if (!dia) return;
    let cancelado = false;
    kvGet<string[]>('vinhetas').then((vistas = []) => {
      if (cancelado || vistas.includes(dataDaFase)) return;
      kvSet('vinhetas', [...vistas, dataDaFase].slice(-40));
      setIntro(dia);
    });
    return () => {
      cancelado = true;
    };
  }, [s.roteiro, s.pronto, dataDaFase]);

  // Moedas voando até o placar.
  useEffect(() => {
    const h = (ev: Event) => {
      if (reduzido) return;
      const { x, y, pontos } = (ev as CustomEvent).detail;
      const id = Math.random();
      setVoando((v) => [...v, { id, x, y, pontos }]);
      setTimeout(() => setVoando((v) => v.filter((m) => m.id !== id)), 900);
    };
    window.addEventListener('moeda', h);
    return () => window.removeEventListener('moeda', h);
  }, [reduzido]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3000);
    return () => clearTimeout(t);
  }, [aviso]);

  const ui = useMemo<Ui>(
    () => ({
      abrirItem: setItem,
      abrirTaxi: setTaxi,
      abrirComprovante: setComprovante,
      aviso: setAviso,
      abrirAcao: setAcao,
      abrirComer: setComerData,
      abrirRestaurante: setRestaurante,
      irParaDia: (d) => {
        setDataEscolhida(d);
        setAba('hoje');
      },
    }),
    [],
  );

  const fecharIntro = useCallback(() => setIntro(null), []);

  // Conquistas: registra em que dias o app foi aberto e confere o que foi ganho.
  const { roteiro: rot, registrarAbertura, ganharConquistas, feitos, aberturas, conquistas: jaGanhas } = s;
  const diaCasa = rot ? dateInTz(agoraMs, rot.viagem.embarque_fuso) : '';
  const diaJapao = dateInTz(agoraMs, TZ_JAPAO);
  useEffect(() => {
    if (rot && s.pronto) registrarAbertura([`casa:${diaCasa}`, `jp:${diaJapao}`]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rot, diaCasa, diaJapao, s.pronto]);
  const ganhasAgora = useMemo(() => (rot ? conquistasGanhas(rot, feitos, aberturas) : []), [rot, feitos, aberturas]);
  useEffect(() => {
    const novas = ganhasAgora.filter((id) => !jaGanhas[id]);
    if (!novas.length || !s.pronto) return;
    ganharConquistas(novas);
    const c = CONQUISTAS.find((x) => x.id === novas[0])!;
    setAviso(`🏅 Conquista: ${c.nome}${novas.length > 1 ? ` (+${novas.length - 1})` : ''}`);
    soltarConfete(s.ajustes.animReduzidas);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ganhasAgora]);
  const moedas = s.roteiro ? totalMoedas(s.roteiro, s.feitos) : 0;
  // "Vamos aqui": a escolha da família entra no dia e as opções antigas somem (só no aparelho).
  const roteiroComEscolhas = useMemo(() => (s.roteiro ? comEscolhas(s.roteiro, s.feitos) : null), [s.roteiro, s.feitos]);

  if (!s.pronto) return <div className="carregando-tela"><Musubi pose="idle" /></div>;

  if (!s.roteiro) {
    return (
      <MotionConfig reducedMotion={reduzido ? 'always' : 'user'}>
        <main className={reduzido ? 'reduzido' : ''}>{s.sync === 'sem_acesso' && s.fonte === 'google' ? <SemAcesso /> : <Entrada />}</main>
      </MotionConfig>
    );
  }

  const roteiro = roteiroComEscolhas ?? s.roteiro;
  const pendAtrasada = temPendenciaAtrasada(roteiro, agoraMs);
  const alvo = placarRef.current?.getBoundingClientRect();

  // V1: tema do mundo e céu pela hora. Tela Hoje = dia aberto (ou hoje); outras telas = hoje.
  const etapa = etapaAtual(roteiro, agoraMs);
  const dataHoje = etapa.tipo === 'durante' ? etapa.data : null;
  const dataTema = (aba === 'hoje' ? dataEscolhida : null) ?? dataHoje;
  const mundo = mundoDoDia(roteiro.dias.find((d) => d.data === dataTema));
  const fusoCeu = dataTema ? fusoDoDia(roteiro, dataTema) : etapa.tipo === 'antes' ? roteiro.viagem.embarque_fuso : TZ_JAPAO;
  const ceu = ceuPorHora(horaDecimal(agoraMs, fusoCeu), mundo);
  const estiloCeu = { '--ceu-topo': ceu.topo, '--ceu-base': ceu.base } as React.CSSProperties;
  const tema = temaAtivo(s.ajustes.tema ?? 'auto', ceu.faixa);

  return (
    <MotionConfig reducedMotion={reduzido ? 'always' : 'user'}>
      <UiCtx.Provider value={ui}>
        <AplicarTema tema={tema} />
        <div className={`app ${reduzido ? 'reduzido' : ''}`} data-mundo={mundo} data-ceu={ceu.faixa} style={estiloCeu}>
          <header className="topo">
            <span className="topo-nome">
              <span lang="ja" className="kanji">今日</span> {roteiro.viagem.nome_viagem}
            </span>
            <span className="topo-dir">
              <span className={`sync ${s.online ? '' : 'sync-off'}`} title={s.online ? 'Online' : 'Sem internet'}>
                {s.fonte === 'demo' ? 'exemplo' : s.online ? `☁️ ${haQuanto(s.atualizadoEm)}` : `🚫☁️ ${haQuanto(s.atualizadoEm)}`}
              </span>
              <span className="placar-moedas" ref={placarRef} aria-label={`${moedas} moedas`}>
                <Moeda /> <b>{moedas}</b>
              </span>
              <button type="button" className={`btn-icone ${aba === 'ajustes' ? 'on' : ''}`} onClick={() => setAba('ajustes')} aria-label="Ajustes">
                ⚙️
              </button>
            </span>
          </header>

          {simulando() && (
            <p className="faixa-sim">
              Modo simulação: {new Date(agoraMs).toLocaleString('pt-BR', { timeZone: 'Asia/Tokyo', dateStyle: 'short', timeStyle: 'short' })} (Japão)
            </p>
          )}
          {s.sync === 'precisa_login' && (
            <button type="button" className="faixa-login" onClick={() => s.atualizar(true)}>
              Entrar de novo para atualizar →
            </button>
          )}
          {s.sync === 'erro' && s.erro && <p className="faixa-login">⚠️ {s.erro}</p>}
          {!!roteiro.avisos?.length && (
            <details className="faixa-login">
              <summary>⚠️ {roteiro.avisos.length} erro(s) na planilha, contornado(s)</summary>
              {roteiro.avisos.map((a) => <p key={a}>{a}</p>)}
            </details>
          )}

          <main className="conteudo">
            {SUBTELAS_MAIS.includes(aba) && (
              <button type="button" className="voltar-mais" onClick={() => setAba('mais')}>
                ← Mais
              </button>
            )}
            <AnimatePresence mode="wait">
              <motion.div key={aba + (dataEscolhida ?? '')} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                {aba === 'hoje' && <Hoje roteiro={roteiro} agoraMs={agoraMs} dataEscolhida={dataEscolhida} setDataEscolhida={setDataEscolhida} irPara={setAba} />}
                {aba === 'agenda' && <Agenda roteiro={roteiro} agoraMs={agoraMs} abrirDia={ui.irParaDia} />}
                {aba === 'gastronomia' && <GastroMapa roteiro={roteiro} hoje={dataHoje} />}
                {aba === 'mais' && <Mais roteiro={roteiro} agoraMs={agoraMs} ir={setAba} />}
                {aba === 'pendencias' && <Pendencias roteiro={roteiro} agoraMs={agoraMs} />}
                {aba === 'contatos' && <Contatos roteiro={roteiro} />}
                {aba === 'financas' && s.financas && (
                  <FinancasTela roteiro={roteiro} hoje={diaJapao} durante={etapa.tipo === 'durante'} />
                )}
                {aba === 'termos' && <Termos />}
                {aba === 'ajustes' && <Ajustes />}
              </motion.div>
            </AnimatePresence>
          </main>

          {s.financas && <GastoRapido />}

          <nav className="abas" aria-label="Telas">
            {(
              [
                ['hoje', '今日', 'Hoje'],
                ['agenda', '🗓️', 'Agenda'],
                ['gastronomia', '🍜', 'Gastronomia'],
                ['mais', '☰', 'Mais'],
              ] as const
            ).map(([k, icone, nome]) => {
              const naSecaoMais = k === 'mais' && SUBTELAS_MAIS.includes(aba);
              const ativa = aba === k || naSecaoMais;
              return (
                <button
                  key={k}
                  type="button"
                  className={ativa ? 'on' : ''}
                  aria-current={ativa ? 'page' : undefined}
                  onClick={() => {
                    setAba(k);
                    if (k === 'hoje') setDataEscolhida(null);
                  }}
                >
                  <span className="aba-icone" lang={k === 'hoje' ? 'ja' : undefined} aria-hidden="true">{icone}</span>
                  {nome}
                  {k === 'mais' && pendAtrasada && <span className="ponto-alerta ponto-aba" role="img" aria-label="Pendência atrasada" />}
                </button>
              );
            })}
          </nav>

          {voando.map((m) => (
            <motion.span
              key={m.id}
              className="moeda-voando"
              initial={{ x: m.x - 14, y: m.y - 14, scale: 1.4 }}
              animate={{ x: (alvo?.left ?? window.innerWidth - 60) + 4, y: (alvo?.top ?? 10) + 2, scale: 0.8 }}
              transition={{ duration: 0.7, ease: [0.5, -0.4, 0.6, 1] }}
            >
              <Moeda size={28} />
              <b>+{m.pontos}</b>
            </motion.span>
          ))}

          <ItemSheet item={item} onFechar={() => setItem(null)} />
          <Taxi alvo={taxi} onFechar={() => setTaxi(null)} />
          <Comprovante nomes={comprovante} onFechar={() => setComprovante(null)} />
          <AcaoSheet acao={acao} hoje={diaCasa} onFechar={() => setAcao(null)} />
          <FolhaDoDia roteiro={roteiro} data={comerData} onFechar={() => setComerData(null)} onAbrir={setRestaurante} />
          <CartaoRestaurante op={restaurante} onFechar={() => setRestaurante(null)} />
          <StageIntro dia={intro} onFim={fecharIntro} reduzido={reduzido} />
          <AnimatePresence>
            {aviso && (
              <motion.p className="toast" role="status" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>
                {aviso}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </UiCtx.Provider>
    </MotionConfig>
  );
}

/** V3: o tema vai no <html> para pintar também o fundo da página e os controles nativos. */
function AplicarTema({ tema }: { tema: 'claro' | 'neon' }) {
  useEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.tema = tema;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'neon' ? '#0B1120' : '#14183F');
    return () => {
      delete raiz.dataset.tema;
    };
  }, [tema]);
  return null;
}
