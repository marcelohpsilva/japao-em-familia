// O cartão do momento: o que a família está fazendo na hora em que o sol está.
import { AnimatePresence, motion } from 'framer-motion';
import type { Cartao } from '../lib/game';
import { formatDuracao } from '../lib/time';
import { useUi } from '../lib/ui';
import { ComSeta, Icone } from './Icone';

export interface NoMomento {
  cartao?: Cartao;
  /** está acontecendo nessa hora (senão, é o próximo) */
  durante: boolean;
}

export function noMomento(comHora: Cartao[], t: number): NoMomento {
  const durante = comHora.filter((c) => c.inicio! <= t && t < c.fim!).pop();
  if (durante) return { cartao: durante, durante: true };
  return { cartao: comHora.find((c) => c.inicio! > t), durante: false };
}

const hhmm = (c: Cartao) => c.itens.find((i) => i.hora_inicio)?.hora_inicio ?? '';
const ate = (c: Cartao) => c.itens.find((i) => i.hora_inicio)?.hora_fim;

export function Momento({ m, aoVivo, t, feito, onMarcar, onVoltar, vazio }: {
  m: NoMomento;
  /** relógio real (hoje, sem mexer no sol) */
  aoVivo: boolean;
  t: number;
  feito: boolean;
  onMarcar(x: number, y: number): void;
  onVoltar?(): void;
  vazio: string;
}) {
  const ui = useUi();
  const c = m.cartao;
  const item = c?.principal;
  const falta = c ? Math.max(1, Math.round((c.inicio! - t) / 60000)) : 0;
  const quando = !c
    ? 'Dia concluído'
    : m.durante
      ? `${aoVivo ? 'Agora' : hhmm(c)}${ate(c) ? `, até ${ate(c)}` : ''}`
      : aoVivo
        ? `${hhmm(c)}, em ${falta < 60 ? `${falta} min` : formatDuracao(falta)}`
        : `Livre até ${hhmm(c)}. Depois:`;
  return (
    <section className={`momento ${m.durante ? 'momento-durante' : ''}`} aria-label="O que fazer nesta hora" aria-live="off">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={c ? c.chave + m.durante : 'fim'}
          className="momento-corpo"
          initial={{ y: 26, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -22, opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          {item && <span className="momento-icone"><Icone n={item.tipo} t={30} /></span>}
          <button type="button" className="momento-texto" disabled={!item} onClick={() => item && ui.abrirItem(item)}>
            <span className="momento-quando">{quando}</span>
            <span className="momento-titulo"><ComSeta t={item ? item.titulo : vazio} /></span>
            {c && c.itens.length > 1 && <span className="momento-sub">ou outra das {c.itens.length} opções</span>}
            {c && c.itens.length === 1 && item?.local && <span className="momento-sub">{item.local}</span>}
          </button>
          {c && (
            <button type="button" className={`check ${feito ? 'check-on' : ''}`} aria-pressed={feito} aria-label={`${feito ? 'Feito' : 'Marcar como feito'}: ${item!.titulo}`} onClick={(e) => onMarcar(e.clientX, e.clientY)}>
              {feito ? <span lang="ja" aria-hidden="true">済</span> : <Icone n="feito" t={20} />}
            </button>
          )}
        </motion.div>
      </AnimatePresence>
      {(item?.comprovante || item?.link_maps || item?.endereco_jp || onVoltar) && (
        <div className="momento-acoes">
          {item?.comprovante && <button type="button" className="btn-mini" onClick={() => ui.abrirComprovante(item.comprovante!)}><Icone n="ingresso" t={18} /> Comprovante</button>}
          {item?.link_maps && <a className="btn-mini" href={item.link_maps} target="_blank" rel="noreferrer"><Icone n="mapa" t={18} /> Maps</a>}
          {item?.endereco_jp && <button type="button" className="btn-mini" onClick={() => ui.abrirTaxi(item)}><Icone n="taxi" t={18} /> Táxi</button>}
          {onVoltar && <button type="button" className="btn-mini btn-agora" onClick={onVoltar}><Icone n="voltar" t={18} /> Agora</button>}
        </div>
      )}
    </section>
  );
}
