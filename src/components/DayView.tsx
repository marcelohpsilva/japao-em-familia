import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Roteiro } from '../types';
import { cartoesDoDia, fechadosDoDia, ideiasDoDia, KANJI_MUNDO, NOME_MUNDO, PONTOS_DIA_CRITICOS, PONTOS_IDEIA, pontosDoCartao, resumoDoDia, rotuloFase, type Cartao } from '../lib/game';
import { formatDia } from '../lib/time';
import { useStore } from '../lib/store';
import { lancarMoeda, useVisivelNaTela } from '../lib/hooks';
import { pling, soltarConfete, vibrar } from '../lib/fx';
import { useUi } from '../lib/ui';
import { ItemCard, type Momento } from './ItemCard';
import { Estrelas, MundoBanner, Musubi } from './Art';
import { StageClear } from './Overlays';
import { BannerEntrada } from './BannerEntrada';
import { ProgressoParque, SilhuetaParque } from './CabecalhoParque';
import { parqueDoDia } from '../lib/parques';
import { premierDoDia } from '../lib/premier';
import { AssistentePremier } from './AssistentePremier';
import { SePerder } from './SePerder';
import { pontoEncontroDoDia } from '../lib/seperder';
import { proximaSaida } from '../lib/sair';
import { HoraDeSair } from './HoraDeSair';
import { carteiraDoDia } from '../lib/carteira';
import { CarteiraDia } from './CarteiraDia';
import { levarDoDia } from '../lib/levar';
import { LevarHoje } from './LevarHoje';
import { useClima } from '../lib/clima';
import { ClimaDia } from './ClimaDia';
import { ALERTA_MUSUBI_MIN, FELIZ_MS, roupaDoDia } from '../lib/musubi';
import { fusoDoDia, horaDecimal } from '../lib/temas';
import { ComerNoDia } from './ComerNoDia';

interface Props {
  roteiro: Roteiro;
  data: string;
  agoraMs: number;
  ehHoje: boolean;
  onMudarDia(data: string): void;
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

function DiaDoRoteiro({ roteiro, data, agoraMs, ehHoje, onMudarDia, idx }: Props & { idx: number }) {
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
  const bannerRef = useRef<HTMLDivElement>(null);
  const bannerVisivel = useVisivelNaTela(bannerRef);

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
  const horaDoDia = ehHoje ? horaDecimal(agoraMs, fusoDoDia(roteiro, data)) : 12;
  const roupa = roupaDoDia(dia, horaDoDia, parque !== null);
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
    pling(ajustes.som);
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
    pling(ajustes.som);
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

  return (
    <div className={`dia mundo-${dia.mundo}`}>
      <header className={`dia-cabecalho cartao-toy ${bonus ? 'bonus bonus-stage' : ''}`}>
        <div ref={bannerRef} className={`banner-mundo ${bannerVisivel && !ajustes.animReduzidas ? 'animado' : ''}`}>
          {parque ? <SilhuetaParque parque={parque} /> : <MundoBanner mundo={dia.mundo} tipoDia={dia.tipo_dia} />}
          <span className={`banner-musubi ${expressao === 'feliz' ? 'pulando' : ''}`} aria-hidden="true">
            <Musubi roupa={roupa} expressao={expressao} size={66} />
          </span>
        </div>
        <span className="marca-dagua" lang="ja" aria-hidden="true">{KANJI_MUNDO[dia.mundo]}</span>
        <div className="dia-nav">
          <button
            type="button"
            className="btn-seta"
            onClick={() => anterior && onMudarDia(anterior.data)}
            disabled={!anterior}
            aria-label="Dia anterior"
          >
            ‹
          </button>
          <div className="dia-titulos">
            <p className="dia-fase">
              <span className="kanji" lang="ja">{KANJI_MUNDO[dia.mundo]}</span> {rotuloFase(dia)}
              {bonus && <span className="selo-bonus">★ BONUS STAGE ★</span>}
            </p>
            <h1 className="dia-titulo">{dia.titulo}</h1>
            <p className="dia-data">
              {ehHoje ? 'Hoje · ' : ''}
              {formatDia(dia.data)} · {NOME_MUNDO[dia.mundo]}
            </p>
          </div>
          <button
            type="button"
            className="btn-seta"
            onClick={() => seguinte && onMudarDia(seguinte.data)}
            disabled={!seguinte}
            aria-label="Próximo dia"
          >
            ›
          </button>
        </div>
        <div className="dia-info">
          <span>🏨 {dia.hotel}</span>
          <Estrelas n={resumo.estrelas} />
        </div>
        <ClimaDia dia={dia} clima={clima} />
        {bonus && <ProgressoParque cartoes={cartoes} feitos={feitos} />}
        <div className="dia-encontro">
          {pontoEncontro && <span className="dia-encontro-ponto">📍 Encontro: <b>{pontoEncontro}</b></span>}
          <button type="button" className="btn-perder" onClick={() => setPerdidoAberto(true)}>🆘 Se a gente se perder</button>
        </div>
        {dia.dica_do_dia && <p className="dica">💡 {dia.dica_do_dia}</p>}
      </header>

      {/* Topo do dia: primeiro o que é da hora (entrada, Premier Access, hora de sair), depois a preparação. */}
      {mostrarEntrada && <BannerEntrada acoes={acoesEntrada} feitos={feitos} onFeito={(c, x, y) => onMarcar(c)(true, x, y)} />}
      {premier.length > 0 && <AssistentePremier key={data} atracoes={premier} abertoInicial={entrouNoDia} />}
      {saida && <HoraDeSair saida={saida} roteiro={roteiro} agoraMs={agoraMs} />}
      <CarteiraDia carteira={carteira} />
      <LevarHoje key={data} coisas={levar} titulo={ehHoje ? 'Levar hoje' : 'Levar neste dia'} />
      <ComerNoDia roteiro={roteiro} data={data} />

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
            ⏰ Em {Math.max(1, Math.round((lembrete.inicio! - agoraMs) / 60000))} min: {lembrete.principal.titulo}
          </motion.button>
        )}
      </AnimatePresence>

      <section className="linha-tempo" aria-label="Linha do tempo do dia">
        {passados.length > 0 && (
          <>
            <button type="button" className="recolhidos" onClick={() => setExpandido((v) => !v)} aria-expanded={expandido}>
              ✓ {passados.length} {passados.length === 1 ? 'item já passou' : 'itens já passaram'}
              <span aria-hidden="true">{expandido ? '▲' : '▼'}</span>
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
              💡 Ideias e sugestões do dia ({ideias.length})
              <span aria-hidden="true">{ideiasAbertas ? '▲' : '▼'}</span>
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
              🚫 Fechado neste dia ({fechados.length})
              <span aria-hidden="true">{fechadosAbertos ? '▲' : '▼'}</span>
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
            Faça todos os itens ⚠️ do dia e ganhe +{PONTOS_DIA_CRITICOS} moedas.
          </p>
        )}
      </section>

      <SePerder roteiro={roteiro} dia={dia} aberta={perdidoAberto} onFechar={() => setPerdidoAberto(false)} />
      <StageClear estrelas={faseConcluida} rotulo={rotuloFase(dia)} onFechar={() => setFaseConcluida(null)} />
    </div>
  );
}
