// Menu "Mais": o que não cabe na barra de baixo.
import type { Roteiro } from '../types';
import { useStore } from '../lib/store';
import { useUi } from '../lib/ui';
import { temPendenciaAtrasada } from '../lib/pendencias';
import { Icone } from './Icone';

export type DestinoMais = 'album' | 'pendencias' | 'financas' | 'contatos' | 'termos' | 'ajustes';

export function Mais({ roteiro, agoraMs, ir }: { roteiro: Roteiro; agoraMs: number; ir(d: DestinoMais): void }) {
  const ui = useUi();
  const { financas } = useStore();
  const atrasada = temPendenciaAtrasada(roteiro, agoraMs);
  const itens: { id: DestinoMais | 'jogos'; icone: string; nome: string; sub: string; alerta?: boolean }[] = [
    { id: 'album', icone: 'album', nome: 'Álbum', sub: 'Carimbos, segredos e conquistas' },
    { id: 'jogos', icone: 'jogo', nome: 'Jogos do Musubi', sub: 'Para filas, trens e esperas' },
    { id: 'pendencias', icone: 'lista', nome: 'Pendências', sub: atrasada ? 'Tem coisa atrasada' : 'O que falta resolver', alerta: atrasada },
    ...(financas ? [{ id: 'financas' as const, icone: 'dinheiro', nome: 'Finanças', sub: 'Orçamento e ações' }] : []),
    { id: 'contatos', icone: 'telefone', nome: 'Contatos', sub: 'Hotéis, emergência e família' },
    { id: 'termos', icone: 'documento', nome: 'Termos e Privacidade', sub: 'Fotos do Google e da Wikipédia' },
    { id: 'ajustes', icone: 'ajustes', nome: 'Ajustes e sincronizar', sub: 'Conta, documentos e aparência' },
  ];
  return (
    <div className="mais">
      <header className="tela-topo"><h1>Mais</h1></header>
      <ul className="mais-lista">
        {itens.map((m) => (
          <li key={m.id}>
            <button type="button" className={`mais-item mais-${m.id}`} onClick={() => (m.id === 'jogos' ? ui.abrirJogo('menu') : ir(m.id))}>
              <span className="mais-icone"><Icone n={m.icone} t={30} /></span>
              <span className="mais-texto">
                <b>{m.nome}</b>
                <small>{m.sub}</small>
              </span>
              {m.alerta && <span className="ponto-alerta" role="img" aria-label="Atenção" />}
              <Icone n="direita" t={18} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
