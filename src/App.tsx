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
import { faixaPorHora, fusoDoDia, horaDecimal, mundoDoDia, temaAtivo } from './lib/temas';
import { UiCtx, type Ui } from './lib/ui';
import type { JogoId } from './lib/jogos';
import { Moeda } from './components/Art';
import { Musubi } from './components/Musubi';
import { Comprovante } from './components/Comprovante';
import { ItemSheet, StageIntro, Taxi } from './components/Overlays';
import { Album } from './components/Album';
import { Esteira } from './components/Esteira';
import { Icone } from './components/Icone';
import { Jogos } from './components/Jogos';
import { MapaViagem } from './components/MapaViagem';
import { FolhaDoDia } from './components/GastroFolha';
import { CartaoRestaurante } from './components/GastroCartao';
import { Termos } from './components/Termos';
import { Mais, type DestinoMais } from './components/Mais';
import { temPendenciaAtrasada } from './lib/pendencias';
import { comEscolhas } from './lib/gastronomia';
import { Ajustes, Contatos, Entrada, etapaAtual, Hoje, Pendencias, SemAcesso } from './components/Screens';

type Aba = 'hoje' | 'viagem' | 'comer' | 'mais' | DestinoMais;

const SUBTELAS_MAIS: Aba[] = ['album', 'pendencias', 'financas', 'contatos', 'termos', 'ajustes'];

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
  const [jogo, setJogo] = useState<JogoId | 'menu' | null>(null);
  const [voando, setVoando] = useState<MoedaVoando[]>([]);
  const placarRef = useRef<HTMLSpanElement>(null);
  const introMostrada = useRef<string | null>(null);

  const reduzido = s.ajustes.animReduzidas;
  // A barra de cima é transparente sobre o palco e vira papel quando a página rola.
  const [rolou, setRolou] = useState(false);
  useEffect(() => {
    const h = () => setRolou(window.scrollY > 90);
    h();
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);
  // Trocar de tela ou de dia começa do alto.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [aba, dataEscolhida]);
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
      abrirJogo: setJogo,
      irParaDia: (d) => {
        setDataEscolhida(d);
        setAba('hoje');
      },
    }),
    [],
  );

  const fecharIntro = useCallback(() => setIntro(null), []);
  const fecharJogo = useCallback(() => setJogo(null), []);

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
    setAviso(`Conquista: ${c.nome}${novas.length > 1 ? ` (+${novas.length - 1})` : ''}`);
    soltarConfete(s.ajustes.animReduzidas);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ganhasAgora]);
  const moedas = s.roteiro ? totalMoedas(s.roteiro, s.feitos) : 0;
  // "Vamos aqui": a escolha da família entra no dia e as opções antigas somem (só no aparelho).
  const roteiroComEscolhas = useMemo(() => (s.roteiro ? comEscolhas(s.roteiro, s.feitos) : null), [s.roteiro, s.feitos]);

  if (!s.pronto) return <div className="carregando-tela"><Musubi pose="idle" className="pula" /></div>;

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

  // Cor do mundo e tema dia/noite pela hora. Tela Hoje = dia aberto (ou hoje); outras telas = hoje.
  const etapa = etapaAtual(roteiro, agoraMs);
  const dataHoje = etapa.tipo === 'durante' ? etapa.data : null;
  const dataTema = (aba === 'hoje' ? dataEscolhida : null) ?? dataHoje;
  const mundo = mundoDoDia(roteiro.dias.find((d) => d.data === dataTema));
  const fusoCeu = dataTema ? fusoDoDia(roteiro, dataTema) : etapa.tipo === 'antes' ? roteiro.viagem.embarque_fuso : TZ_JAPAO;
  const tema = temaAtivo(s.ajustes.tema ?? 'auto', faixaPorHora(horaDecimal(agoraMs, fusoCeu)));
  const comPalco = aba === 'hoje';
  const diaTopo = roteiro.dias.find((d) => d.data === dataTema);
  const tituloTopo = diaTopo?.titulo ?? roteiro.viagem.nome_viagem;
  const avisos = (
    <>
      {s.sync === 'erro' && s.erro && <p className="faixa-login"><Icone n="importante" t={18} /> {s.erro}</p>}
      {!!roteiro.avisos?.length && (
        <details className="faixa-login">
          <summary>{roteiro.avisos.length} erro(s) na planilha, contornado(s)</summary>
          {roteiro.avisos.map((a) => <p key={a}>{a}</p>)}
        </details>
      )}
    </>
  );

  return (
    <MotionConfig reducedMotion={reduzido ? 'always' : 'user'}>
      <UiCtx.Provider value={ui}>
        <AplicarTema tema={tema} mundo={mundo} reduzido={reduzido} />
        <div className={`app mundo-${mundo} ${reduzido ? 'reduzido' : ''}`}>
          <header className={`topo ${comPalco && !rolou ? 'topo-palco' : ''}`}>
            {s.sync === 'precisa_login' ? (
              <button type="button" className="sync sync-entrar" aria-label="Entrar de novo para atualizar" onClick={() => s.atualizar(true)}><Icone n="atualizar" t={18} />{!(comPalco && rolou) && ' Atualizar'}</button>
            ) : (
              <span className={`sync ${s.online ? '' : 'sync-off'}`} role="status" aria-label={`${s.online ? 'Online' : 'Sem internet'}, atualizado ${haQuanto(s.atualizadoEm)}`}>
                <Icone n={s.online ? 'nuvem' : 'offline'} t={18} /> {!(comPalco && rolou) && (s.fonte === 'demo' ? 'exemplo' : haQuanto(s.atualizadoEm))}
              </span>
            )}
            <span className="topo-nome" aria-hidden="true">{comPalco && rolou ? tituloTopo : ''}</span>
            <button type="button" className="placar-moedas" onClick={() => setAba('album')} aria-label={`${moedas} moedas. Abrir o álbum`}>
              <span ref={placarRef}><Moeda size={24} /></span> <b>{moedas}</b>
            </button>
            <button type="button" className="btn-icone" onClick={() => setAba('ajustes')} aria-label="Ajustes"><Icone n="ajustes" /></button>
          </header>

          {simulando() && (
            <p className="faixa-sim">
              Simulação: {new Date(agoraMs).toLocaleString('pt-BR', { timeZone: 'Asia/Tokyo', dateStyle: 'short', timeStyle: 'short' })} no Japão
            </p>
          )}

          <main className="conteudo">
            {SUBTELAS_MAIS.includes(aba) && (
              <button type="button" className="voltar-mais" onClick={() => setAba('mais')}>
                <Icone n="esquerda" t={18} /> Mais
              </button>
            )}
            {!comPalco && avisos}
            <AnimatePresence mode="wait">
              <motion.div key={aba} initial={{ opacity: 0, y: comPalco ? 0 : 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                {aba === 'hoje' && <Hoje roteiro={roteiro} agoraMs={agoraMs} dataEscolhida={dataEscolhida} setDataEscolhida={setDataEscolhida} irPara={setAba} />}
                {aba === 'hoje' && avisos}
                {aba === 'viagem' && (
                  <MapaViagem roteiro={roteiro} hoje={dataHoje} antes={etapa.tipo === 'antes'} horaAgora={horaDecimal(agoraMs, TZ_JAPAO)} abrirDia={ui.irParaDia} abrirAlbum={() => setAba('album')} />
                )}
                {aba === 'comer' && <Esteira roteiro={roteiro} hoje={dataHoje} />}
                {aba === 'album' && <Album roteiro={roteiro} abrirDia={ui.irParaDia} />}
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

          <nav className={`abas ${s.financas ? 'com-gasto' : ''}`} aria-label="Telas">
            {(
              [
                ['hoje', 'hoje', 'Hoje'],
                ['viagem', 'viagem', 'Viagem'],
                ['comer', 'refeicao', 'Comer'],
                ['mais', 'mais', 'Mais'],
              ] as const
            ).map(([k, icone, nome]) => {
              const ativa = aba === k || (k === 'mais' && SUBTELAS_MAIS.includes(aba));
              return (
                <button
                  key={k}
                  type="button"
                  className={ativa ? 'on' : ''}
                  aria-current={ativa ? 'page' : undefined}
                  onClick={() => {
                    setAba(k);
                    if (k === 'hoje') {
                      setDataEscolhida(null);
                      window.scrollTo({ top: 0, behavior: reduzido ? 'auto' : 'smooth' });
                    }
                  }}
                >
                  {ativa && <motion.span layoutId="aba" className="aba-papel" transition={{ type: 'spring', stiffness: 480, damping: 34 }} />}
                  <Icone n={icone} t={26} />
                  <span>{nome}</span>
                  {k === 'mais' && pendAtrasada && <span className="ponto-alerta ponto-aba" role="img" aria-label="Pendência atrasada" />}
                </button>
              );
            })}
            {s.financas && <GastoRapido />}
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
          <Jogos aberto={jogo} onFechar={fecharJogo} />
          <StageIntro dia={intro} onFim={fecharIntro} reduzido={reduzido} />
          <AnimatePresence>
            {aviso && (
              <motion.p key={intro ? 'abertura' : 'normal'} className={`toast ${intro ? 'toast-abertura' : ''}`} role="status" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>
                {aviso}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </UiCtx.Provider>
    </MotionConfig>
  );
}

/** O tema e a cor do mundo vão no <html> para pintar também o fundo da página e os controles nativos. */
function AplicarTema({ tema, mundo, reduzido }: { tema: 'claro' | 'neon'; mundo: string; reduzido: boolean }) {
  useEffect(() => {
    document.body.classList.toggle('reduzido', reduzido);
  }, [reduzido]);
  useEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.tema = tema;
    raiz.dataset.mundo = mundo;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'neon' ? '#0F1330' : '#F4F6FB');
    return () => {
      delete raiz.dataset.tema;
    };
  }, [tema, mundo]);
  return null;
}
