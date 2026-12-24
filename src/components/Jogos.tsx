// Porta dos mini games: só baixa os jogos quando alguém abre um, e um erro neles nunca derruba o app.
import { Component, lazy, Suspense, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { JOGOS, medalha, numero, useRecordes, type JogoId } from '../lib/jogos';
import { useUi } from '../lib/ui';
import { Icone } from './Icone';
import { Musubi } from './Musubi';

const Fliperama = lazy(() => import('../jogos/Fliperama'));

class Rede extends Component<{ aoCair(): void; children: ReactNode }, { caiu: boolean }> {
  state = { caiu: false };
  static getDerivedStateFromError() {
    return { caiu: true };
  }
  componentDidCatch() {
    this.props.aoCair();
  }
  render() {
    return this.state.caiu ? null : this.props.children;
  }
}

export function Jogos({ aberto, onFechar }: { aberto: JogoId | 'menu' | null; onFechar(): void }) {
  const ui = useUi();
  if (!aberto) return null;
  return createPortal(
    <Rede aoCair={() => { ui.aviso('O jogo não abriu. Feche o app, abra de novo e tente.'); onFechar(); }}>
      <Suspense fallback={<div className="jogo-abrindo"><Musubi pose="jump" size={130} className="pula" /></div>}>
        <Fliperama inicial={aberto} onFechar={onFechar} />
      </Suspense>
    </Rede>,
    document.body,
  );
}

/** Convite com o Musubi, no ponto do app em que o jogo faz sentido. */
export function ConviteJogo({ id }: { id: JogoId }) {
  const ui = useUi();
  const r = useRecordes()[id];
  const f = JOGOS[id];
  const n = r ? medalha(id, r.melhor) : 0;
  return (
    <button type="button" className="convite-jogo" onClick={() => ui.abrirJogo(id)}>
      <Musubi roupa={f.roupa} size={86} />
      <span className="convite-texto">
        <b>{f.nome}</b>
        <small>{f.convite}</small>
        {r && <small className="convite-recorde">Recorde: {numero(r.melhor)}{f.unidade === 'm' ? ' m' : ''}{n > 0 && `, ${['', 'bronze', 'prata', 'ouro'][n]}`}</small>}
      </span>
      <Icone n="direita" t={20} />
    </button>
  );
}
