// Menu "Mais": o que não cabe na barra de baixo.
import type { Roteiro } from '../types';
import { useStore } from '../lib/store';
import { temPendenciaAtrasada } from '../lib/pendencias';

export type DestinoMais = 'pendencias' | 'financas' | 'contatos' | 'termos' | 'ajustes';

export function Mais({ roteiro, agoraMs, ir }: { roteiro: Roteiro; agoraMs: number; ir(d: DestinoMais): void }) {
  const { financas } = useStore();
  const atrasada = temPendenciaAtrasada(roteiro, agoraMs);
  const itens: { id: DestinoMais; icone: string; nome: string; sub: string; alerta?: boolean }[] = [
    { id: 'pendencias', icone: '📋', nome: 'Pendências', sub: atrasada ? 'Tem coisa atrasada' : 'O que falta resolver', alerta: atrasada },
    ...(financas ? [{ id: 'financas' as const, icone: '💴', nome: 'Finanças', sub: 'Orçamento e ações' }] : []),
    { id: 'contatos', icone: '📞', nome: 'Contatos', sub: 'Hotéis, emergência e família' },
    { id: 'termos', icone: '📄', nome: 'Termos e Privacidade', sub: 'Fotos do Google e da Wikipédia' },
    { id: 'ajustes', icone: '⚙️', nome: 'Ajustes e sincronizar', sub: 'Conta, documentos e aparência' },
  ];
  return (
    <div className="mais">
      <h1 className="tela-titulo">Mais</h1>
      <ul className="mais-lista">
        {itens.map((m) => (
          <li key={m.id}>
            <button type="button" className="cartao-toy mais-item" onClick={() => ir(m.id)}>
              <span className="mais-icone" aria-hidden="true">{m.icone}</span>
              <span className="mais-texto">
                <b>{m.nome}</b>
                <small>{m.sub}</small>
              </span>
              {m.alerta && <span className="ponto-alerta" role="img" aria-label="Atenção" />}
              <span aria-hidden="true">›</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
