import { useId, useState } from 'react';
import { ehPendencia } from '../lib/pendencias';
import { motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion';
import type { Cartao } from '../lib/game';
import { pontosDoCartao } from '../lib/game';
import { TEXTO_PAGAR, TEXTO_STATUS, horaAConfirmar, ienes, nomeDoFuso, useUi } from '../lib/ui';
import { formatDuracao } from '../lib/time';
import { fmtCad, fmtIenes, resumoComparador, temComparador, textoCambio, type Cambio } from '../lib/comparador';
import { useCambio } from '../lib/cambio';
import type { Item } from '../types';
import { BotaoCopiar } from './Overlays';
import { EtiquetaLinha, FaixaAviso, Wayfinding } from './Wayfinding';
import { ComSeta, Icone } from './Icone';

export type Momento = 'passado' | 'agora' | 'proximo' | 'futuro' | 'livre';

interface Props {
  cartao: Cartao;
  feito: boolean;
  momento: Momento;
  minutosParaComecar?: number;
  onMarcar(feito: boolean, x: number, y: number): void;
}

function Hora({ item }: { item: Item }) {
  if (!item.hora_inicio) {
    return <span className="hora hora-livre">{horaAConfirmar(item) ? 'horário a confirmar' : 'a qualquer hora'}</span>;
  }
  const cidade = nomeDoFuso(item.fuso);
  return (
    <span className="hora">
      {item.hora_inicio}
      {item.hora_fim && <small>{item.hora_fim}</small>}
      {cidade && <small className="hora-fuso">hora de {cidade}</small>}
    </span>
  );
}

function Botoes({ item }: { item: Item }) {
  const ui = useUi();
  // com comprovante, Maps e táxi viram ícones para caber numa linha
  const curto = !!item.comprovante;
  return (
    <div className="item-botoes">
      {item.comprovante && (
        <button type="button" className="btn-mini" onClick={(e) => { e.stopPropagation(); ui.abrirComprovante(item.comprovante!); }}>
          <Icone n="ingresso" t={18} /> Comprovante
        </button>
      )}
      {item.link_maps && (
        <a className={`btn-mini ${curto ? 'so-icone' : ''}`} href={item.link_maps} target="_blank" rel="noreferrer" aria-label="Abrir no Maps" onClick={(e) => e.stopPropagation()}>
          <Icone n="mapa" t={curto ? 22 : 18} />{!curto && ' Maps'}
        </a>
      )}
      {item.endereco_jp && (
        <button type="button" className={`btn-mini ${curto ? 'so-icone' : ''}`} aria-label="Mostrar ao taxista" onClick={(e) => { e.stopPropagation(); ui.abrirTaxi(item); }}>
          <Icone n="taxi" t={curto ? 22 : 18} />{!curto && ' Taxista'}
        </button>
      )}
    </div>
  );
}

function Corpo({ item }: { item: Item }) {
  const blocoTransporte = item.tipo === 'transporte' && !!(item.linha || item.codigo_linha || item.de);
  return (
    <>
      {blocoTransporte ? (
        <span className="transporte">
          {(item.linha || item.codigo_linha) && <EtiquetaLinha item={item} />}
          {(item.de || item.para) && (
            <span className="trajeto">
              {item.de} <b><Icone n="direita" t={13} rotulo="para" /></b> {item.para}
            </span>
          )}
          <span className="meta">
            {item.duracao_min ? `${formatDuracao(item.duracao_min)}` : ''}
            {item.duracao_min && item.como_pagar ? ' · ' : ''}
            {item.como_pagar ? TEXTO_PAGAR[item.como_pagar] : ''}
          </span>
        </span>
      ) : (
        (item.local || item.descricao) && <span className="item-sub">{item.local ?? item.descricao}</span>
      )}
      <Wayfinding item={item} comEtiqueta={!blocoTransporte} />
      <FaixaAviso texto={item.aviso} />
    </>
  );
}

function Preco({ jpy, cambio }: { jpy?: number; cambio: Cambio }) {
  if (jpy === undefined) return <dd>—</dd>;
  if (jpy === 0) return <dd className="comp-preco">grátis</dd>;
  return (
    <dd className="comp-preco">
      {fmtIenes(jpy)} <small>{fmtCad(jpy, cambio)}</small>
    </dd>
  );
}

function PainelComparador({ item, id }: { item: Item; id: string }) {
  const cambio = useCambio();
  const resumo = resumoComparador(item, cambio);
  return (
    <section id={id} className="comparador" aria-label="Táxi ou transporte público">
      <div className="comp-colunas">
        <div className="comp-col">
          <h3 className="comp-titulo"><Icone n="taxi" t={18} /> Táxi</h3>
          <dl>
            <dt>Tempo</dt>
            <dd className="comp-tempo">{item.taxi_min !== undefined ? `${item.taxi_min} min` : '—'}</dd>
            <dt>Preço</dt>
            <Preco jpy={item.taxi_jpy} cambio={cambio} />
          </dl>
        </div>
        <div className="comp-col">
          <h3 className="comp-titulo"><Icone n="transporte" t={18} /> Ônibus/metrô</h3>
          <dl>
            <dt>Tempo</dt>
            <dd className="comp-tempo">{item.publico_min !== undefined ? `${item.publico_min} min` : '—'}</dd>
            <dt>Preço</dt>
            <Preco jpy={item.publico_jpy} cambio={cambio} />
          </dl>
          {item.publico_rota && <p className="comp-rota">{item.publico_rota}</p>}
        </div>
      </div>
      {resumo && <p className="comp-resumo">{resumo}</p>}
      <p className="comp-rodape">
        Valores estimados para 3 pessoas.
        <br />
        <small className={cambio.fonte === 'fixo' ? 'cambio-fixo' : undefined}>{textoCambio(cambio)}</small>
      </p>
    </section>
  );
}

export function ItemCard({ cartao, feito, momento, minutosParaComecar, onMarcar }: Props) {
  const ui = useUi();
  const item = cartao.principal;
  const grupo = cartao.itens.length > 1;
  const x = useMotionValue(0);
  const fundo = useTransform(x, [0, 120], ['rgba(255,199,44,0)', 'rgba(255,199,44,.9)']);

  const fimArraste = (_: unknown, info: PanInfo) => {
    if (info.offset.x > 90 && !feito) onMarcar(true, info.point.x, info.point.y);
  };

  // Num grupo de opções, vale o deslocamento (e o comparador) da primeira opção que tiver um.
  const deslocamento = cartao.itens.find((i) => i.deslocamento_proximo)?.deslocamento_proximo;
  const itemComparador = cartao.itens.find(temComparador);
  const [comparando, setComparando] = useState(false);
  const idPainel = useId();
  const pendente = cartao.itens.some(ehPendencia);
  const classes = ['item', `item-${momento}`, feito ? 'item-feito' : '', cartao.critico ? 'item-critico' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <motion.div className={`item-wrap wrap-${momento}`} style={{ background: fundo }} layout="position">
      <motion.article
        className={classes}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0, right: 0.6 }}
        dragSnapToOrigin
        style={{ x }}
        onDragEnd={fimArraste}
      >
        {/* canhoto do bilhete: hora e tipo */}
        <div className="canhoto">
          <Hora item={item} />
          <Icone n={grupo ? 'camadas' : item.tipo} t={26} />
        </div>
        <div className="bilhete">
          <div className="item-linha">
            <button
              type="button"
              className="item-conteudo"
              onClick={() => (grupo ? undefined : ui.abrirItem(item))}
              tabIndex={grupo ? -1 : 0}
            >
              {(momento === 'agora' || (momento === 'proximo' && minutosParaComecar !== undefined)) && (
                <span className={momento === 'agora' ? 'selo-agora' : 'selo-proximo'}>
                  {momento === 'agora' ? 'Agora' : `Em ${minutosParaComecar! < 60 ? `${minutosParaComecar} min` : formatDuracao(minutosParaComecar!)}`}
                </span>
              )}
              <span className="item-titulo"><ComSeta t={grupo ? 'Escolha uma opção' : item.titulo} /></span>
              {!grupo && <Corpo item={item} />}
              {(cartao.critico || pendente || (!grupo && item.custo_previsto_jpy !== undefined)) && (
                <span className="selos">
                  {cartao.critico && <span className="selo selo-critico"><Icone n="importante" t={14} /> Importante</span>}
                  {pendente && <span className="selo selo-pendente">{TEXTO_STATUS[item.status]}</span>}
                  {!grupo && item.custo_previsto_jpy !== undefined && <span className="selo">{ienes(item.custo_previsto_jpy)}</span>}
                </span>
              )}
            </button>
            <button
              type="button"
              className={`check ${feito ? 'check-on' : ''}`}
              aria-pressed={feito}
              aria-label={feito ? `Desmarcar ${item.titulo}` : `Marcar como feito: ${item.titulo} (+${pontosDoCartao(cartao)} moedas)`}
              onClick={(e) => onMarcar(!feito, e.clientX, e.clientY)}
            >
              {feito ? <span lang="ja" aria-hidden="true">済</span> : <Icone n="feito" t={20} />}
            </button>
          </div>
          {!grupo && item.codigo_reserva && (
            <div className="reserva">
              <span className="reserva-rotulo">Reserva</span>
              <span className="reserva-codigo">{item.codigo_reserva}</span>
              <BotaoCopiar texto={item.codigo_reserva} rotulo="Copiar" copiado="Copiado" className="btn-mini" />
            </div>
          )}
          {grupo && (
            <ul className="opcoes">
              {cartao.itens.map((op) => (
                <li key={op.id}>
                  <button type="button" className="opcao" onClick={() => ui.abrirItem(op)}>
                    <span>{op.titulo}</span>
                    {op.custo_previsto_jpy !== undefined && <small>{ienes(op.custo_previsto_jpy)}</small>}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!grupo && <Botoes item={item} />}
        </div>
      </motion.article>
      {(deslocamento || itemComparador) && (
        <div className="deslocamento">
          <Icone n="andar" t={20} />
          {deslocamento && <span>{deslocamento}</span>}
          {itemComparador && (
            <button
              type="button"
              className={`btn-comparar ${comparando ? 'on' : ''}`}
              aria-expanded={comparando}
              aria-controls={idPainel}
              onClick={() => setComparando((v) => !v)}
            >
              Táxi ou metrô? <Icone n="baixo" t={14} className="seta" />
            </button>
          )}
        </div>
      )}
      {itemComparador && comparando && <PainelComparador item={itemComparador} id={idPainel} />}
    </motion.div>
  );
}
