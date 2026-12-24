import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Roteiro } from '../types';
import { cartoesDoDia, fechadosDoDia, ideiasDoDia, PONTOS_DIA_CRITICOS, PONTOS_IDEIA, pontosDoCartao, resumoDoDia, rotuloFase, type Cartao } from '../lib/game';
import { formatDia, zonedToEpoch } from '../lib/time';
import { kvGet, kvSet } from '../lib/db';
import { useStore } from '../lib/store';
import { lancarMoeda } from '../lib/hooks';
import { soltarConfete, vibrar } from '../lib/fx';
import { som } from '../lib/som';
import { useUi } from '../lib/ui';
import { ItemCard, type Momento } from './ItemCard';
import { Estrelas } from './Art';
import { Musubi } from './Musubi';
import { ComSeta, Icone } from './Icone';
import { Palco, segredoPorId, type Marco } from './Palco';
import { MusubiVivo, type Fala } from './MusubiVivo';
import { Momento as CartaoDoMomento, noMomento } from './Momento';
import { Bolsos } from './Bolsos';
import { cenaDoDia, segredosDaCena, type Segredo } from '../cena/segredos';
import { HORA_MIN, textoDaHora } from '../cena/tinta';
import { useSegredos } from '../lib/segredosAchados';
import { StageClear } from './Overlays';
import { BannerEntrada } from './BannerEntrada';
import { ProgressoParque } from './CabecalhoParque';
import { parqueDoDia } from '../lib/parques';
import { premierDoDia } from '../lib/premier';
import { AssistentePremier } from './AssistentePremier';
import { SePerder } from './SePerder';
import { pontoEncontroDoDia } from '../lib/seperder';
import { proximaSaida } from '../lib/sair';
import { HoraDeSair } from './HoraDeSair';
import { carteiraDoDia } from '../lib/carteira';
import { levarDoDia } from '../lib/levar';
import { condicao, LIMITE_RAJADA_KMH, useClima } from '../lib/clima';
import { ClimaDia } from './ClimaDia';
import { jogoDaRoupa, JOGOS } from '../lib/jogos';
import { ALERTA_MUSUBI_MIN, FELIZ_MS, roupaDoDia } from '../lib/musubi';
import { fusoDoDia, horaDecimal } from '../lib/temas';

interface Props {
  roteiro: Roteiro;
  data: string;
  agoraMs: number;
  ehHoje: boolean;
  onMudarDia(data: string): void;
  /** avisos da tela Hoje que entram logo abaixo dos bolsos */
  antes?: React.ReactNode;
}

export function DayView(props: Props) {
  const idx = props.roteiro.dias.findIndex((d) => d.data === props.data);
  if (idx < 0) {
    return (
      <div className="vazio">
        <Musubi pose="sleep" />
        <p>Nenhum dia {formatDia(props.data)} no roteiro.</p>
      </div>
    );
  }
  return <DiaDoRoteiro {...props} idx={idx} />;
}

function DiaDoRoteiro({ roteiro, data, agoraMs, ehHoje, onMudarDia, antes, idx }: Props & { idx: number }) {
  const { feitos, marcar, ajustes, fonte, online } = useStore();
  const clima = useClima(roteiro, fonte === 'demo', online);
  const ui = useUi();
  const [expandido, setExpandido] = useState(false);
  const [ideiasAbertas, setIdeiasAbertas] = useState(false);
  const [fechadosAbertos, setFechadosAbertos] = useState(false);
  const [faseConcluida, setFaseConcluida] = useState<number | null>(null);
  const [perdidoAberto, setPerdidoAberto] = useState(false);
  const [feliz, setFeliz] = useState(false);
  const timerFeliz = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timerFeliz.current), []);
  const vibrados = useRef(new Set<string>());
  // Hora em que a pessoa deixou o sol. Vale só para o dia em que ela mexeu.
  const [vista, setVista] = useState<{ data: string; hora: number } | null>(null);
  const [achou, setAchou] = useState<Segredo | null>(null);
  const achados = useSegredos();
  const dicaVista = useRef(true);
  const [dicaSol, setDicaSol] = useState(false);
  useEffect(() => {
    void kvGet<boolean>('dica-sol').then((v) => {
      dicaVista.current = !!v;
      setDicaSol(!v);
    });
  }, []);
  // Outro dia: fecha o que estava aberto no anterior.
  useEffect(() => {
    setExpandido(false);
    setIdeiasAbertas(false);
    setFechadosAbertos(false);
    setAchou(null);
  }, [data]);

  const dia = roteiro.dias[idx];
  const cartoes = useMemo(() => cartoesDoDia(roteiro, data), [roteiro, data]);
  const ideias = useMemo(() => ideiasDoDia(roteiro, data), [roteiro, data]);
  const fechados = useMemo(() => fechadosDoDia(roteiro, data), [roteiro, data]);

  const resumo = resumoDoDia(roteiro, dia, feitos);

  // Classifica os cartões pelo relógio (só no dia de hoje).
  // Itens sem hora nunca são recolhidos: continuam na posição da planilha.
  const passados: Cartao[] = [];
  const restantes: Cartao[] = [];
  for (const c of cartoes) {
    if (ehHoje && c.fim !== undefined && c.fim <= agoraMs) passados.push(c);
    else restantes.push(c);
  }
  const comHora = restantes.filter((c) => c.inicio !== undefined);
  const atual = ehHoje ? comHora.find((c) => c.inicio! <= agoraMs && agoraMs < c.fim!) : undefined;
  const proximo = ehHoje ? comHora.find((c) => c.inicio! > agoraMs) : undefined;

  // Lembrete dentro do app: item crítico começando dentro do lembrete_min.
  const lembrete = ehHoje
    ? comHora.find((c) => {
        if (!c.critico || feitos[c.chave]) return false;
        const min = (c.inicio! - agoraMs) / 60000;
        return min > 0 && min <= (c.principal.lembrete_min ?? 30);
      })
    : undefined;

  useEffect(() => {
    if (lembrete && !vibrados.current.has(lembrete.chave)) {
      vibrados.current.add(lembrete.chave);
      vibrar(200);
    }
  }, [lembrete]);

  // Item 10: ações "ao entrar". Aparecem no dia de hoje depois das 07:00 (hora do dia)
  // ou assim que o primeiro item do dia for marcado como feito.
  const acoesEntrada = cartoes.filter((c) => c.itens.some((i) => i.gatilho === 'entrada'));
  const primeiro = cartoes[0];
  const entrouNoDia = ehHoje && (horaDecimal(agoraMs, fusoDoDia(roteiro, data)) >= 7 || (!!primeiro && !!feitos[primeiro.chave]));
  const mostrarEntrada = entrouNoDia && acoesEntrada.length > 0;
  const premier = useMemo(() => premierDoDia(roteiro, data), [roteiro, data]);
  // V5: dia com item tipo parque vira "Bonus Stage".
  const parque = parqueDoDia(roteiro, dia);
  const pontoEncontro = pontoEncontroDoDia(roteiro, data);
  const saida = ehHoje ? proximaSaida(cartoes, agoraMs, feitos) : null;
  const carteira = useMemo(() => carteiraDoDia(cartoes, ideias), [cartoes, ideias]);
  const levar = useMemo(() => levarDoDia(data, cartoes), [data, cartoes]);
  // V4: Musubi no cenário. Alerta > feliz > roupa do contexto.
  const alerta = ehHoje && cartoes.some((c) => c.critico && !feitos[c.chave] && c.inicio !== undefined && c.inicio > agoraMs && c.inicio - agoraMs <= ALERTA_MUSUBI_MIN * 60000);
  const expressao = alerta ? 'alerta' : feliz ? 'feliz' : 'neutra';

  const momento = (c: Cartao): Momento => {
    if (c.inicio === undefined) return 'livre';
    if (!ehHoje) return 'futuro';
    if (c === atual) return 'agora';
    if (c === proximo) return 'proximo';
    return 'futuro';
  };

  const onMarcar = (c: Cartao) => (feito: boolean, x: number, y: number) => {
    const antes = resumoDoDia(roteiro, dia, feitos);
    marcar(c.chave, feito);
    if (!feito) return;
    vibrar();
    som((b) => b.moeda());
    lancarMoeda(x, y, pontosDoCartao(c));
    if (c.critico) {
      setFeliz(true);
      clearTimeout(timerFeliz.current);
      timerFeliz.current = setTimeout(() => setFeliz(false), FELIZ_MS);
    }
    const depois = resumoDoDia(roteiro, dia, { ...feitos, [c.chave]: Date.now() });
    if (!antes.criticosOk && depois.criticosOk) {
      setTimeout(() => {
        setFaseConcluida(depois.estrelas || 1);
        soltarConfete(ajustes.animReduzidas);
      }, 500);
    }
  };

  // Ideia feita: só o bônus de moedas, sem estrelas nem fase concluída.
  const onMarcarIdeia = (c: Cartao) => (feito: boolean, x: number, y: number) => {
    marcar(c.chave, feito);
    if (!feito) return;
    vibrar();
    som((b) => b.moeda());
    lancarMoeda(x, y, pontosDoCartao(c));
  };

  const renderCartao = (c: Cartao) => (
    <ItemCard
      key={c.chave}
      cartao={c}
      feito={!!feitos[c.chave]}
      momento={momento(c)}
      minutosParaComecar={c === proximo ? Math.max(1, Math.round((c.inicio! - agoraMs) / 60000)) : undefined}
      onMarcar={onMarcar(c)}
    />
  );

  const anterior = roteiro.dias[idx - 1];
  const seguinte = roteiro.dias[idx + 1];
  const bonus = parque !== null;
  const idCena = cenaDoDia(roteiro, dia);

  // ---------- o sol: a hora que o palco mostra ----------
  const tz = fusoDoDia(roteiro, data);
  const comHoraDoDia = useMemo(() => cartoes.filter((c) => c.inicio !== undefined), [cartoes]);
  const marcos = useMemo<Marco[]>(
    () => comHoraDoDia
      .map((c) => ({ hora: horaDecimal(c.inicio!, tz), titulo: c.principal.titulo }))
      .filter((m) => m.hora >= HORA_MIN),
    [comHoraDoDia, tz],
  );
  const horaBase = ehHoje ? Math.max(HORA_MIN, horaDecimal(agoraMs, tz)) : marcos[0]?.hora ?? 9;
  const horaVista = vista?.data === data ? vista.hora : null;
  const hora = horaVista ?? horaBase;
  const t = horaVista === null && ehHoje ? agoraMs : zonedToEpoch(data, textoDaHora(hora), tz);
  const m = noMomento(comHoraDoDia, t);
  const previsao = clima?.dias[dia.mundo]?.[data];
  const cond = previsao && condicao(previsao.codigo);
  const climaCena = useMemo(
    () => (cond ? { nublado: cond.nublado ? 1 : 0, neve: cond.neve, chuva: cond.nublado && !cond.neve && /chuva|garoa|tempestade/i.test(cond.texto) } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [previsao?.codigo],
  );
  const ventoForte = !!previsao && dia.mundo === 'fuji' && previsao.rajada >= LIMITE_RAJADA_KMH;
  const onHora = useCallback((h: number) => {
    setVista({ data, hora: h });
    if (!dicaVista.current) {
      dicaVista.current = true;
      setDicaSol(false);
      void kvSet('dica-sol', true);
    }
  }, [data]);

  // Musubi no palco: a roupa segue a hora do sol e o que está acontecendo nela.
  const tipoAgora = m.durante ? m.cartao?.principal.tipo : undefined;
  const roupaBase = roupaDoDia(dia, hora, parque !== null);
  const roupa = roupaBase === 'dormindo' ? roupaBase : tipoAgora === 'refeicao' ? 'fome' : tipoAgora === 'transporte' && roupaBase !== 'viagem' ? 'trem' : roupaBase;
  const doLugar = segredosDaCena(idCena);
  const faltam = doLugar.filter((x) => !achados[x.id]);
  const jogoAgora = jogoDaRoupa(roupa);
  const falas: Fala[] = [
    ...(dia.dica_do_dia ? [{ texto: dia.dica_do_dia }] : []),
    ...(roupa !== 'dormindo' ? [{ texto: JOGOS[jogoAgora].convite, acao: { nome: 'Jogar', fazer: () => ui.abrirJogo(jogoAgora) } }] : []),
    ...(faltam.length ? [{ texto: `Tem ${faltam.length} ${faltam.length === 1 ? 'segredo escondido' : 'segredos escondidos'} neste cenário. ${faltam[0].dica}` }] : [{ texto: 'Vocês já acharam todos os segredos daqui!' }]),
    ...(cond ? [{ texto: `${cond.texto}, de ${Math.round(previsao.min)}° a ${Math.round(previsao.max)}°. ${previsao.min < 5 ? 'Leve gorro e luvas!' : 'Leve um casaco.'}` }] : []),
  ];
  const abertura = achou ? { texto: `${achou.nome}! ${achou.fato}`, jp: achou.jp } : null;

  return (
    <div className={`dia mundo-${dia.mundo}`}>
      <Palco id={idCena} hora={hora} rotuloHora={ehHoje && horaVista === null ? textoDaHora(horaDecimal(agoraMs, tz)) : undefined} clima={climaCena} marcos={marcos} onHora={onHora} onSegredo={(id) => setAchou({ ...segredoPorId(id) })} dica={dicaSol ? 'arraste' : undefined}>
        <header className="palco-titulo">
          <div>
            <h1 className={dia.titulo.length > 24 ? 'titulo-longo' : undefined}><ComSeta t={dia.titulo} /></h1>
            <p>
              {ehHoje ? `Hoje, ${formatDia(dia.data).split(', ')[1]}` : formatDia(dia.data)} · {rotuloFase(dia).replace(' · Fase', ', fase')}
              {bonus && <span className="selo-bonus"><Icone n="estrela" t={12} /> bônus</span>}
            </p>
          </div>
          <span className="palco-setas">
            <button type="button" onClick={() => anterior && onMudarDia(anterior.data)} disabled={!anterior} aria-label="Dia anterior"><Icone n="esquerda" t={20} /></button>
            <button type="button" onClick={() => seguinte && onMudarDia(seguinte.data)} disabled={!seguinte} aria-label="Próximo dia"><Icone n="direita" t={20} /></button>
          </span>
        </header>
        <MusubiVivo key={data} roupa={roupa} expressao={expressao} falas={falas} abertura={abertura} />
      </Palco>

      <CartaoDoMomento
        m={m}
        aoVivo={ehHoje && horaVista === null}
        t={t}
        feito={!!(m.cartao && feitos[m.cartao.chave])}
        onMarcar={(x, y) => m.cartao && onMarcar(m.cartao)(!feitos[m.cartao.chave], x, y)}
        onVoltar={ehHoje && horaVista !== null ? () => setVista(null) : undefined}
        vazio={cartoes.length ? 'Bom descanso!' : dia.resumo || 'Nada marcado neste dia.'}
      />

      <motion.div key={data} className="dia-corpo" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
      {/* Primeiro o que é da hora (entrada, Premier Access, hora de sair), depois a preparação. */}
      {mostrarEntrada && <BannerEntrada acoes={acoesEntrada} feitos={feitos} onFeito={(c, x, y) => onMarcar(c)(true, x, y)} />}
      {saida && (saida.sairMs !== undefined || saida.alvo !== noMomento(comHoraDoDia, agoraMs).cartao) && <HoraDeSair saida={saida} roteiro={roteiro} agoraMs={agoraMs} />}
      {ventoForte && <ClimaDia dia={dia} clima={clima} />}
      <Bolsos roteiro={roteiro} dia={dia} clima={clima} carteira={carteira} levar={levar} parque={bonus} onPerder={() => setPerdidoAberto(true)} />
      {antes}
      {premier.length > 0 && <AssistentePremier key={data} atracoes={premier} abertoInicial={entrouNoDia} />}
      {(dia.dica_do_dia || pontoEncontro) && (
        <ul className="notas-do-dia">
          {dia.dica_do_dia && <li><Icone n="ideia" /> <span>{dia.dica_do_dia}</span></li>}
          {pontoEncontro && <li><Icone n="encontro" /> <span>Ponto de encontro: <b>{pontoEncontro}</b></span></li>}
        </ul>
      )}
      <header className="roteiro-topo">
        <h2>Roteiro do dia</h2>
        <Estrelas n={resumo.estrelas} size={22} />
        {parque ? <ProgressoParque cartoes={cartoes} feitos={feitos} /> : (
          <div className="parque-progresso">
            <span className="parque-progresso-texto">{resumo.feitos} de {resumo.total} feitos</span>
            <div className="parque-barra" role="progressbar" aria-valuemin={0} aria-valuemax={resumo.total} aria-valuenow={resumo.feitos} aria-label="Itens feitos">
              <span style={{ width: `${resumo.total ? (resumo.feitos / resumo.total) * 100 : 0}%` }} />
            </div>
          </div>
        )}
      </header>

      <AnimatePresence>
        {lembrete && (
          <motion.button
            type="button"
            className="faixa-lembrete"
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => ui.abrirItem(lembrete.principal)}
          >
            <Icone n="relogio" /> <span>Em {Math.max(1, Math.round((lembrete.inicio! - agoraMs) / 60000))} min: {lembrete.principal.titulo}</span>
          </motion.button>
        )}
      </AnimatePresence>

      <section className="linha-tempo" aria-label="Linha do tempo do dia">
        {passados.length > 0 && (
          <>
            <button type="button" className="recolhidos" onClick={() => setExpandido((v) => !v)} aria-expanded={expandido}>
              <span>{passados.length} {passados.length === 1 ? 'item já passou' : 'itens já passaram'}</span>
              <Icone n="baixo" t={18} className="seta" />
            </button>
            <AnimatePresence initial={false}>
              {expandido && (
                <motion.div
                  className="passados"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                >
                  {passados.map((c) => (
                    <ItemCard key={c.chave} cartao={c} feito={!!feitos[c.chave]} momento="passado" onMarcar={onMarcar(c)} />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
        {restantes.map(renderCartao)}
        {ehHoje && comHora.length === 0 && passados.length > 0 && (
          <div className="vazio">
            <Musubi pose="sleep" size={88} />
            <p>Nada mais hoje. Bom descanso!</p>
          </div>
        )}
        {cartoes.length === 0 && (
          <div className="vazio">
            <Musubi pose="idle" size={88} />
            <p>{dia.resumo || 'Sem itens neste dia.'}</p>
          </div>
        )}
        {ideias.length > 0 && (
          <div className="ideias">
            <button type="button" className="recolhidos" onClick={() => setIdeiasAbertas((v) => !v)} aria-expanded={ideiasAbertas}>
              <Icone n="ideia" /> <span>Ideias e sugestões do dia ({ideias.length})</span>
              <Icone n="baixo" t={18} className="seta" />
            </button>
            <AnimatePresence initial={false}>
              {ideiasAbertas && (
                <motion.div
                  className="passados"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                >
                  <p className="legenda">Opcionais: não contam para as estrelas. Fez? Marque e ganhe +{PONTOS_IDEIA} moedas de bônus.</p>
                  {ideias.map((c) => (
                    <ItemCard
                      key={c.chave}
                      cartao={c}
                      feito={!!feitos[c.chave]}
                      momento={c.inicio === undefined ? 'livre' : 'futuro'}
                      onMarcar={onMarcarIdeia(c)}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
        {fechados.length > 0 && (
          <div className="ideias">
            <button type="button" className="recolhidos" onClick={() => setFechadosAbertos((v) => !v)} aria-expanded={fechadosAbertos}>
              <Icone n="proibido" /> <span>Fechado neste dia ({fechados.length})</span>
              <Icone n="baixo" t={18} className="seta" />
            </button>
            {fechadosAbertos && (
              <ul className="opcoes fechados">
                {fechados.map((it) => (
                  <li key={it.id}>
                    <button type="button" className="opcao" onClick={() => ui.abrirItem(it)}>
                      <span>{it.titulo}</span>
                      <small>Fechado</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {resumo.criticos > 0 && (
          <p className="legenda">
            Faça todos os itens importantes do dia e ganhe +{PONTOS_DIA_CRITICOS} moedas.
          </p>
        )}
      </section>

      <SePerder roteiro={roteiro} dia={dia} aberta={perdidoAberto} onFechar={() => setPerdidoAberto(false)} />
      <StageClear estrelas={faseConcluida} dia={dia} cena={idCena} onFechar={() => setFaseConcluida(null)} />
      </motion.div>
    </div>
  );
}
