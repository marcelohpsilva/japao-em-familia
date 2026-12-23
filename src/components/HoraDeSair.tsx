// Item 15: cartão "Hora de sair" na tela Hoje.
import type { Roteiro } from '../types';
import { fusoDoItem } from '../lib/game';
import { ALERTA_SAIR_MIN, FOLGA_SAIR_MIN, type HoraDeSair as Saida } from '../lib/sair';
import { useUi } from '../lib/ui';
import { Icone } from './Icone';

function hhmm(ms: number, tz: string) {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms));
}

function emQuanto(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}

export function HoraDeSair({ saida, roteiro, agoraMs }: { saida: Saida; roteiro: Roteiro; agoraMs: number }) {
  const ui = useUi();
  const item = saida.alvo.principal;
  const tz = fusoDoItem(item, roteiro);
  const comeca = hhmm(saida.alvo.inicio!, tz);
  if (saida.sairMs === undefined) {
    return (
      <button type="button" className="hora-sair" onClick={() => ui.abrirItem(item)}>
        <span className="hora-sair-titulo"><Icone n="relogio" t={24} /> Próximo importante: {item.titulo}</span>
        <span className="hora-sair-sub">Começa às {comeca}</span>
      </button>
    );
  }
  const falta = Math.ceil((saida.sairMs - agoraMs) / 60000);
  const urgente = falta < ALERTA_SAIR_MIN;
  return (
    <button
      type="button"
      className={`hora-sair ${urgente ? 'urgente' : ''}`}
      onClick={() => ui.abrirItem(item)}
      aria-live={urgente ? 'polite' : undefined}
    >
      <span className="hora-sair-titulo">
        <Icone n="andar" t={24} /> {falta > 0 ? <>Sair em <b>{emQuanto(falta)}</b> ({hhmm(saida.sairMs, tz)})</> : <b>Hora de sair!</b>}
      </span>
      <span className="hora-sair-sub">
        Para {item.titulo}, às {comeca} · {saida.trajetoMin} min de trajeto + {FOLGA_SAIR_MIN} de folga
      </span>
    </button>
  );
}
