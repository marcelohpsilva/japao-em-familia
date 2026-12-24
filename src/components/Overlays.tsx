import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Dia, Item, StatusItem } from '../types';
import { useStore, type ResultadoComprovante } from '../lib/store';
import { NOME_TIPO, STATUS_PENDENTE, TEXTO_PAGAR, TEXTO_STATUS, copiar, horaAConfirmar, ienes, nomeDoFuso, useUi } from '../lib/ui';
import { rotuloFase, PONTOS_DIA_CRITICOS } from '../lib/game';
import { formatDuracao } from '../lib/time';
import { koto, vibrar } from '../lib/fx';
import { rotuloArquivo } from '../lib/comprovantes';
import { separarLevar } from '../lib/levar';
import { roupaDoDia } from '../lib/musubi';
import { cenaDoDia } from '../cena/segredos';
import type { CenaId } from '../cena/cenas';
import { Estrelas } from './Art';
import { Musubi } from './Musubi';
import { Carimbo } from './Carimbo';
import { ComSeta, Icone } from './Icone';
import { Palco } from './Palco';
import { EtiquetaLinha, FaixaAviso, Wayfinding } from './Wayfinding';

/** Folha que sobe de baixo. */
export function Folha({ aberta, onFechar, titulo, children }: { aberta: boolean; onFechar(): void; titulo: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!aberta) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onFechar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [aberta, onFechar]);
  // Vai direto para o <body>: dentro da barra ou de uma tela animada, "fixo" deixaria de ser fixo.
  return createPortal(
    <AnimatePresence>
      {aberta && (
        <motion.div className="folha-fundo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onFechar}>
          <motion.div
            className="folha"
            role="dialog"
            aria-modal="true"
            aria-label={titulo}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="folha-alca" aria-hidden="true" />
            <button type="button" className="btn-fechar" onClick={onFechar} aria-label="Fechar"><Icone n="fechar" t={18} /></button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** Copia um texto (por padrão o endereço em japonês, para colar no app de táxi ou mandar por mensagem). */
export function BotaoCopiar({ texto, rotulo = 'Copiar endereço', copiado = 'Endereço copiado', className = 'btn' }: {
  texto: string;
  rotulo?: string;
  copiado?: string;
  className?: string;
}) {
  const [estado, setEstado] = useState<'' | 'ok' | 'erro'>('');
  return (
    <button
      type="button"
      className={className}
      aria-live="polite"
      onClick={async (e) => {
        e.stopPropagation();
        setEstado((await copiar(texto)) ? 'ok' : 'erro');
        setTimeout(() => setEstado(''), 2000);
      }}
    >
      <Icone n={estado === 'ok' ? 'feito' : 'copiar'} t={17} /> {estado === 'ok' ? copiado : estado === 'erro' ? 'Não deu para copiar' : rotulo}
    </button>
  );
}

const O_QUE_FALTA: Record<string, string> = {
  a_reservar: 'Falta fazer a reserva.',
  a_confirmar: 'Falta confirmar a reserva.',
  contratar_no_japao: 'Falta comprar ou contratar lá no Japão.',
};

/**
 * Pendência: mostra o que falta e permite concluir (grava o novo status na planilha).
 * Com promover, serve para uma ideia virar item da linha do tempo (mesma gravação, mesma confirmação).
 */
function BlocoPendencia({ item, onConcluida, promover = false }: { item: Item; onConcluida(): void; promover?: boolean }) {
  const { podeEditar, fonte, online, concluirPendencia } = useStore();
  const ui = useUi();
  const [escolha, setEscolha] = useState<StatusItem | null>(null);
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const opcoes: StatusItem[] = promover
    ? ['contratar_no_japao', 'reservado', 'comprado']
    : item.status === 'contratar_no_japao' ? ['comprado', 'reservado'] : ['reservado', 'comprado'];
  const pode = fonte === 'demo' || podeEditar;

  const confirmar = () => {
    if (!escolha) return;
    setGravando(true);
    setErro(null);
    // Chamado direto no toque: se precisar pedir permissão ao Google, a janela abre na hora.
    concluirPendencia(item.id, escolha).then((r) => {
      setGravando(false);
      if (r.ok) {
        vibrar(60);
        const feito = promover ? 'Ideia promovida a item' : 'Pendência concluída';
        ui.aviso(fonte === 'demo' ? `${feito} (modo exemplo: só neste aparelho)` : `${feito}. Planilha atualizada!`);
        onConcluida();
      } else {
        setErro(r.motivo);
      }
    });
  };

  return (
    <section className="pendencia-box">
      <p className="pendencia-titulo">
        <span className="selo selo-pendente">{TEXTO_STATUS[item.status]}</span>{' '}
        {promover ? 'Ainda não está no roteiro do dia.' : O_QUE_FALTA[item.status] ?? ''}
      </p>
      {!pode ? (
        <p className="legenda" style={{ textAlign: 'left' }}>
          Só quem pode editar a planilha Roteiro consegue {promover ? 'promover esta ideia' : 'concluir esta pendência'}.
        </p>
      ) : escolha ? (
        <div className="pendencia-confirma">
          <p>
            Gravar <b>{TEXTO_STATUS[escolha]}</b> no status deste item{fonte === 'demo' ? '' : ' na planilha Roteiro'}?
          </p>
          <button type="button" className="btn btn-primario" onClick={confirmar} disabled={gravando}>
            {gravando ? 'Gravando…' : promover ? 'Sim, promover' : 'Sim, concluir'}
          </button>
          <button type="button" className="btn" onClick={() => setEscolha(null)} disabled={gravando}>Cancelar</button>
        </div>
      ) : (
        <>
          <p className="pendencia-pergunta">{promover ? 'Promover a item: como vai ficar?' : 'Já resolveu? Marque como ficou:'}</p>
          <div className="pendencia-opcoes">
            {opcoes.map((o) => (
              <button key={o} type="button" className="btn" disabled={fonte !== 'demo' && !online} onClick={() => setEscolha(o)}>
                {TEXTO_STATUS[o]}
              </button>
            ))}
          </div>
          {fonte !== 'demo' && !online && <p className="legenda">Sem internet: {promover ? 'promova' : 'conclua'} quando tiver sinal.</p>}
        </>
      )}
      {erro && <p className="aviso-box">{erro}</p>}
    </section>
  );
}

export function ItemSheet({ item, onFechar }: { item: Item | null; onFechar(): void }) {
  const ui = useUi();
  return (
    <Folha aberta={!!item} onFechar={onFechar} titulo={item?.titulo ?? ''}>
      {item && (
        <div className="detalhe">
          <h2><ComSeta t={item.titulo} /></h2>
          <p className="detalhe-hora">
            <Icone n={item.tipo} t={24} rotulo={NOME_TIPO[item.tipo]} />{' '}
            {item.hora_inicio
              ? `${item.hora_inicio}${item.hora_fim ? ` – ${item.hora_fim}` : ''}`
              : horaAConfirmar(item) ? 'Horário a confirmar' : 'A qualquer hora'}
            {nomeDoFuso(item.fuso) ? ` (hora de ${nomeDoFuso(item.fuso)})` : ''}
          </p>
          {item.aviso && <p className="detalhe-aviso"><FaixaAviso texto={item.aviso} /></p>}
          {STATUS_PENDENTE.has(item.status) && <BlocoPendencia key={item.id} item={item} onConcluida={onFechar} />}
          {item.status === 'ideia' && <BlocoPendencia key={item.id} item={item} onConcluida={onFechar} promover />}
          {item.codigo_reserva && (
            <div className="reserva reserva-detalhe">
              <span className="reserva-rotulo">Reserva</span>
              <span className="reserva-codigo">{item.codigo_reserva}</span>
              <BotaoCopiar texto={item.codigo_reserva} rotulo="Copiar" copiado="Copiado" className="btn-mini" />
            </div>
          )}
          {item.critico && <p className="selo selo-critico"><Icone n="importante" t={14} /> Importante{item.lembrete_min ? ` · lembrete ${item.lembrete_min} min antes` : ''}</p>}
          <dl className="detalhe-lista">
            {item.local && (<><dt>Local</dt><dd>{item.local}</dd></>)}
            {item.descricao && (<><dt>Descrição</dt><dd>{item.descricao}</dd></>)}
            {(item.linha || item.codigo_linha) && (
              <>
                <dt>Linha</dt>
                <dd>
                  <EtiquetaLinha item={item} />
                  {item.codigo_linha && item.linha && item.linha !== item.codigo_linha && <> {item.linha}</>}
                </dd>
              </>
            )}
            {(item.saida_estacao || item.baldeacao_info) && (
              <>
                <dt>Na estação</dt>
                <dd><Wayfinding item={{ ...item, codigo_linha: undefined }} comEtiqueta={false} /></dd>
              </>
            )}
            {(item.de || item.para) && (<><dt>Trajeto</dt><dd>{item.de} → {item.para}</dd></>)}
            {item.duracao_min !== undefined && (<><dt>Duração</dt><dd>{formatDuracao(item.duracao_min)}</dd></>)}
            {item.como_pagar && (<><dt>Como pagar</dt><dd>{TEXTO_PAGAR[item.como_pagar]}</dd></>)}
            <dt>Status</dt><dd>{TEXTO_STATUS[item.status] ?? item.status}</dd>
            {item.custo_previsto_jpy !== undefined && (
              <>
                <dt>Custo previsto</dt>
                <dd>{ienes(item.custo_previsto_jpy)}</dd>
              </>
            )}
            {item.pago !== undefined && (<><dt>Pago</dt><dd>{item.pago ? 'Sim' : 'Não'}</dd></>)}
            {item.levar && (<><dt>Levar</dt><dd><ul className="levar-detalhe">{separarLevar(item.levar).map((t) => <li key={t}>{t}</li>)}</ul></dd></>)}
            {item.notas && (<><dt>Notas</dt><dd>{item.notas}</dd></>)}
          </dl>
          <div className="detalhe-botoes">
            {item.comprovante && (
              <button type="button" className="btn" onClick={() => ui.abrirComprovante(item.comprovante!)}><Icone n="ingresso" /> Comprovante</button>
            )}
            {item.link_oficial && (
              <a className="btn" href={item.link_oficial} target="_blank" rel="noreferrer"><Icone n="site" /> Site oficial</a>
            )}
            {item.link_maps && (
              <a className="btn" href={item.link_maps} target="_blank" rel="noreferrer"><Icone n="mapa" /> Abrir no Maps</a>
            )}
            {item.endereco_jp && (
              <>
                <button type="button" className="btn" onClick={() => ui.abrirTaxi(item)}><Icone n="taxi" /> Mostrar ao taxista</button>
                <BotaoCopiar texto={item.endereco_jp} />
              </>
            )}
          </div>
        </div>
      )}
    </Folha>
  );
}

/** Endereço em japonês em letra grande, para mostrar ao taxista. */
export function Taxi({ alvo, onFechar }: { alvo: { titulo: string; endereco_jp?: string; local?: string } | null; onFechar(): void }) {
  return (
    <AnimatePresence>
      {alvo && (
        <motion.div className="taxi" role="dialog" aria-modal="true" aria-label="Mostrar ao taxista" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onFechar}>
          <p className="taxi-pedido" lang="ja">ここへ行ってください</p>
          <p className="taxi-endereco" lang="ja">{alvo.endereco_jp}</p>
          <p className="taxi-local">{alvo.local ?? alvo.titulo}</p>
          {alvo.endereco_jp && <BotaoCopiar texto={alvo.endereco_jp} />}
          <button type="button" className="btn" onClick={onFechar}>Fechar</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Abre os documentos de um item. A coluna "comprovante" pode ter vários nomes separados
 * por ";", e cada nome pode corresponder a vários arquivos (ex.: um ingresso por pessoa).
 */
export function Comprovante({ nomes, onFechar }: { nomes: string | null; onFechar(): void }) {
  const { resolver, abrirArquivo, procurarDeNovo, fonte, online, arvore } = useStore();
  const refs = (nomes ?? '').split(';').map((x) => x.trim()).filter(Boolean);
  const resolucoes = refs.map((r) => ({ ref: r, ...resolver(r) }));
  const arquivos = [...new Map(resolucoes.flatMap((r) => r.arquivos).map((a) => [a.id, a])).values()];
  const naoAchados = resolucoes.filter((r) => !r.arquivos.length).map((r) => r.ref);
  const [i, setI] = useState(0);
  const [res, setRes] = useState<ResultadoComprovante | null>(null);
  const [procurou, setProcurou] = useState(false);
  const atual = arquivos[i];

  useEffect(() => {
    setI(0);
    setProcurou(false);
  }, [nomes]);

  // Não achou nada? Relê as pastas uma vez (pode ter sido enviado depois da última atualização).
  useEffect(() => {
    if (nomes && fonte === 'google' && online && !procurou && naoAchados.length) {
      setProcurou(true);
      void procurarDeNovo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nomes, naoAchados.length, procurou]);

  useEffect(() => {
    if (!atual) {
      setRes(null);
      return;
    }
    let url: string | null = null;
    let vivo = true;
    setRes(null);
    abrirArquivo(atual).then((r) => {
      if (!vivo) {
        if (r.ok) URL.revokeObjectURL(r.url);
        return;
      }
      if (r.ok) url = r.url;
      setRes(r);
    });
    return () => {
      vivo = false;
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atual?.id]);

  const local = atual ? atual.caminho.join(' › ') : '';

  return (
    <Folha aberta={!!nomes} onFechar={onFechar} titulo="Comprovante">
      <div className="comprovante">
        <h2>{arquivos.length > 1 ? `Comprovantes (${arquivos.length})` : 'Comprovante'}</h2>
        {arquivos.length > 1 && (
          <div className="abas-docs" role="tablist" aria-label="Documentos">
            {arquivos.map((a, k) => (
              <button key={a.id} type="button" role="tab" aria-selected={k === i} className={k === i ? 'on' : ''} onClick={() => setI(k)}>
                {rotuloArquivo(a)}
              </button>
            ))}
          </div>
        )}
        {atual && (
          <p className="comprovante-nome">
            {local ? `${local} › ` : ''}
            {atual.nome}
          </p>
        )}
        {fonte === 'demo' && (
          <div className="aviso-box">
            <Musubi pose="idle" size={64} />
            <p>No modo exemplo não há documentos. Entre com o Google para ver os reais.</p>
          </div>
        )}
        {fonte !== 'demo' && !arquivos.length && (
          <div className="aviso-box">
            <Musubi pose="idle" size={64} />
            <p>
              Documento não achado na pasta Viagem-Japao
              {arvore.length === 0 ? ' (em Ajustes, toque em Atualizar agora para ler as pastas)' : ''}.
            </p>
            <p className="comprovante-nome">Procurado: {naoAchados.join('; ')}</p>
          </div>
        )}
        {atual && !res && <p className="carregando">Abrindo…</p>}
        {res && !res.ok && (
          <div className="aviso-box">
            <Musubi pose="idle" size={64} />
            <p>{res.motivo}</p>
          </div>
        )}
        {res?.ok && (
          <>
            {res.mime.startsWith('image/') ? (
              <img src={res.url} alt={`Comprovante ${res.nome}`} className="comprovante-img" />
            ) : (
              <object data={res.url} type={res.mime} className="comprovante-pdf" aria-label={`Comprovante ${res.nome}`}>
                <p>Não deu para mostrar aqui.</p>
              </object>
            )}
            <a className="btn" href={res.url} target="_blank" rel="noreferrer" download={res.nome}>
              Abrir em tela cheia
            </a>
          </>
        )}
        {arquivos.length > 0 && naoAchados.length > 0 && (
          <p className="legenda">Não achado: {naoAchados.join('; ')}</p>
        )}
      </div>
    </Folha>
  );
}

/** Abertura do dia: o livro pop-up abre em tela cheia, uma vez por dia. Um toque pula. */
export function StageIntro({ dia, onFim, reduzido = false }: { dia: Dia | null; onFim(): void; reduzido?: boolean }) {
  const { roteiro } = useStore();
  useEffect(() => {
    if (!dia) return;
    const t = setTimeout(onFim, reduzido ? 1800 : 2600);
    return () => clearTimeout(t);
  }, [dia, onFim, reduzido]);
  return (
    <AnimatePresence>
      {dia && roteiro && (
        <motion.div
          className={`intro mundo-${dia.mundo}`}
          role="button"
          tabIndex={0}
          aria-label={`${rotuloFase(dia)}: ${dia.titulo}. Tocar para começar`}
          onClick={onFim}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onFim()}
          exit={{ y: '-100%' }}
          transition={{ duration: 0.5, ease: [0.7, 0, 0.2, 1] }}
        >
          <Palco id={cenaDoDia(roteiro, dia)} hora={9.5} className="palco-cheio">
            <motion.div className="intro-texto" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
              <h1><ComSeta t={dia.titulo} /></h1>
              <p>{rotuloFase(dia)}</p>
            </motion.div>
            <motion.div className="intro-musubi" initial={{ y: 260 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 190, damping: 13, delay: 0.65 }}>
              <Musubi pose="jump" roupa={roupaDoDia(dia, 12, dia.tipo_dia === 'parque')} size={150} />
            </motion.div>
          </Palco>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Fase concluída: a família aperta o carimbo do dia, como nas estações do Japão. */
export function StageClear({ estrelas, dia, cena, onFechar }: { estrelas: number | null; dia: Dia; cena: CenaId; onFechar(): void }) {
  const { ajustes } = useStore();
  const [desceu, setDesceu] = useState(false);
  const [carimbado, setCarimbado] = useState(false);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (estrelas === null) {
      setDesceu(false);
      setCarimbado(false);
    }
    return () => clearTimeout(espera.current);
  }, [estrelas]);
  const apertar = () => {
    if (carimbado || desceu) return;
    setDesceu(true);
    espera.current = setTimeout(() => {
      setCarimbado(true);
      vibrar(80);
      koto(ajustes.som, 0);
      setTimeout(() => setDesceu(false), 160);
    }, 230);
  };
  return (
    <AnimatePresence>
      {estrelas !== null && (
        <motion.div className="fase-ok-fundo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div
            className={`fase-ok mundo-${dia.mundo}`}
            role="dialog"
            aria-modal="true"
            aria-label="Fase concluída"
            initial={{ y: 80, rotate: -3, opacity: 0 }}
            animate={{ y: 0, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', damping: 17, stiffness: 220 }}
          >
            <h2>{carimbado ? 'Dia carimbado!' : 'Dia vencido!'}</h2>
            <p><ComSeta t={dia.titulo} /></p>
            <div className="mesa-carimbo">
              <span className="lugar-carimbo" aria-hidden="true" />
              {carimbado && (
                <motion.span className="tinta-carimbo" initial={{ scale: 1.25, opacity: 0.4, rotate: -9 }} animate={{ scale: 1, opacity: 1, rotate: -9 }} transition={{ duration: 0.2 }}>
                  <Carimbo cena={cena} mundo={dia.mundo} data={dia.data} nome={dia.titulo} size={168} />
                </motion.span>
              )}
              <motion.button
                type="button"
                className="carimbo-cabo"
                onClick={apertar}
                aria-label="Apertar o carimbo"
                disabled={carimbado}
                animate={carimbado && !desceu ? { y: -190, opacity: 0, rotate: 14 } : desceu ? { y: 26, rotate: 0 } : { y: [-22, -30, -22], rotate: [-3, 3, -3] }}
                transition={carimbado || desceu ? { duration: 0.2, ease: [0.5, 0, 0.9, 0.5] } : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <svg viewBox="0 0 120 150" width="132" height="165" aria-hidden="true">
                  <path d="M42 26a18 18 0 1 1 36 0c0 12-7 16-7 32v22H49V58c0-16-7-20-7-32z" fill="#A9683C" />
                  <path d="M60 8a18 18 0 0 1 18 18c0 12-7 16-7 32v22H60z" fill="#8A4F2A" />
                  <path d="M18 80h84a8 8 0 0 1 8 8v26H10V88a8 8 0 0 1 8-8z" fill="#C98149" />
                  <path d="M60 80h42a8 8 0 0 1 8 8v26H60z" fill="#A9683C" />
                  <path d="M12 114h96v12H12z" fill="var(--mundo)" />
                </svg>
              </motion.button>
            </div>
            {carimbado ? (
              <motion.div className="fase-ok-fim" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                <Estrelas n={estrelas} size={38} />
                <p>Todos os itens importantes feitos: <b>+{PONTOS_DIA_CRITICOS} moedas</b></p>
                <button type="button" className="btn btn-primario" onClick={onFechar} autoFocus>Continuar</button>
              </motion.div>
            ) : (
              <p className="fase-ok-dica">Toque no carimbo para marcar a página de hoje.</p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
