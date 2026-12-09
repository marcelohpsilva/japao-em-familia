import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { Dia, Item, StatusItem } from '../types';
import { useStore, type ResultadoComprovante } from '../lib/store';
import { ICONE_TIPO, STATUS_PENDENTE, TEXTO_PAGAR, TEXTO_STATUS, copiar, horaAConfirmar, ienes, nomeDoFuso, useUi } from '../lib/ui';
import { KANJI_MUNDO, NOME_MUNDO, rotuloFase, PONTOS_DIA_CRITICOS } from '../lib/game';
import { formatDuracao } from '../lib/time';
import { vibrar } from '../lib/fx';
import { rotuloArquivo } from '../lib/comprovantes';
import { separarLevar } from '../lib/levar';
import { Estrelas, MundoBanner, Musubi } from './Art';
import { EtiquetaLinha, FaixaAviso, Wayfinding } from './Wayfinding';

/** Folha que sobe de baixo. */
export function Folha({ aberta, onFechar, titulo, children }: { aberta: boolean; onFechar(): void; titulo: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!aberta) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onFechar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [aberta, onFechar]);
  return (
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
            <button type="button" className="btn-fechar" onClick={onFechar} aria-label="Fechar">✕</button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Copia um texto (por padrão o endereço em japonês, para colar no app de táxi ou mandar por mensagem). */
export function BotaoCopiar({ texto, rotulo = '📋 Copiar endereço', copiado = '✓ Endereço copiado', className = 'btn' }: {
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
      {estado === 'ok' ? copiado : estado === 'erro' ? 'Não deu para copiar' : rotulo}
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
        const feito = promover ? '✓ Ideia promovida a item' : '✓ Pendência concluída';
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
            {gravando ? 'Gravando…' : promover ? '✓ Sim, promover' : '✓ Sim, concluir'}
          </button>
          <button type="button" className="btn" onClick={() => setEscolha(null)} disabled={gravando}>Cancelar</button>
        </div>
      ) : (
        <>
          <p className="pendencia-pergunta">{promover ? 'Promover a item: como vai ficar?' : 'Já resolveu? Marque como ficou:'}</p>
          <div className="pendencia-opcoes">
            {opcoes.map((o) => (
              <button key={o} type="button" className="btn" disabled={fonte !== 'demo' && !online} onClick={() => setEscolha(o)}>
                ✓ {TEXTO_STATUS[o]}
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
          <p className="detalhe-tipo">{ICONE_TIPO[item.tipo]} {item.tipo}</p>
          <h2>{item.titulo}</h2>
          <p className="detalhe-hora">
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
              <BotaoCopiar texto={item.codigo_reserva} rotulo="📋 Copiar" copiado="✓ Copiado" className="btn-mini" />
            </div>
          )}
          {item.critico && <p className="selo selo-critico">⚠️ Importante{item.lembrete_min ? ` · lembrete ${item.lembrete_min} min antes` : ''}</p>}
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
              <button type="button" className="btn" onClick={() => ui.abrirComprovante(item.comprovante!)}>🎫 Comprovante</button>
            )}
            {item.link_oficial && (
              <a className="btn" href={item.link_oficial} target="_blank" rel="noreferrer">🌐 Site oficial ↗</a>
            )}
            {item.link_maps && (
              <a className="btn" href={item.link_maps} target="_blank" rel="noreferrer">📍 Abrir no Maps</a>
            )}
            {item.endereco_jp && (
              <>
                <button type="button" className="btn" onClick={() => ui.abrirTaxi(item)}>🚕 Mostrar ao taxista</button>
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
        <h2>🎫 {arquivos.length > 1 ? `Comprovantes (${arquivos.length})` : 'Comprovante'}</h2>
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
            📁 {local ? `${local} › ` : ''}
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
              {arvore.length === 0 ? ' (toque em ⚙️ › Atualizar agora para ler as pastas)' : ''}.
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

/** Abertura de fase (V2): "Mundo 1 · Fase 3 — Osaka" por 1,2 s. Um toque pula. Com animações reduzidas, só texto. */
export function StageIntro({ dia, onFim, reduzido = false }: { dia: Dia | null; onFim(): void; reduzido?: boolean }) {
  useEffect(() => {
    if (!dia) return;
    const t = setTimeout(onFim, reduzido ? 1800 : 1200);
    return () => clearTimeout(t);
  }, [dia, onFim, reduzido]);
  const legenda = dia ? `${rotuloFase(dia)} — ${NOME_MUNDO[dia.mundo] ?? dia.mundo}` : '';
  if (reduzido) {
    return dia ? (
      <button type="button" className={`intro intro-estatica mundo-${dia.mundo}`} onClick={onFim} aria-label={`${legenda}. Tocar para pular`}>
        <p className="intro-kanji" lang="ja">{KANJI_MUNDO[dia.mundo]}</p>
        <p className="intro-fase">{legenda}</p>
        <p className="intro-titulo">{dia.titulo}</p>
      </button>
    ) : null;
  }
  return (
    <AnimatePresence>
      {dia && (
        <motion.button
          type="button"
          className={`intro mundo-${dia.mundo}`}
          onClick={onFim}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          aria-label={`${legenda}. Tocar para pular`}
        >
          <div className="intro-banner" aria-hidden="true">
            <MundoBanner mundo={dia.mundo} />
          </div>
          <motion.div initial={{ scale: 0.6, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 15 }}>
            <Musubi pose="jump" size={110} />
          </motion.div>
          <motion.p className="intro-kanji" lang="ja" initial={{ x: -60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.25 }}>
            {KANJI_MUNDO[dia.mundo]}
          </motion.p>
          <motion.p className="intro-fase" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.25 }}>
            {legenda}
          </motion.p>
          <p className="intro-titulo">{dia.titulo}</p>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export function StageClear({ estrelas, rotulo, onFechar }: { estrelas: number | null; rotulo: string; onFechar(): void }) {
  return (
    <AnimatePresence>
      {estrelas !== null && (
        <motion.div className="fase-ok-fundo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onFechar}>
          <motion.div
            className="fase-ok cartao-toy"
            role="dialog"
            aria-modal="true"
            aria-label="Fase concluída"
            initial={{ scale: 0.5, rotate: -6 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', damping: 10 }}
          >
            <Musubi pose="jump" size={100} />
            <p className="fase-ok-titulo">Fase concluída!</p>
            <p>{rotulo}</p>
            <Estrelas n={estrelas} size={36} />
            <p className="fase-ok-bonus">Todos os itens importantes feitos: +{PONTOS_DIA_CRITICOS} moedas</p>
            <button type="button" className="btn btn-primario" onClick={onFechar}>Continuar</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
