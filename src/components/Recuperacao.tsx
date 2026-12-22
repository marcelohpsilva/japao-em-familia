// Se alguma tela quebrar, mostra como sair do problema em vez de ficar em branco.
import { Component, type ReactNode } from 'react';
import { kvGet, kvSet } from '../lib/db';

export class Recuperacao extends Component<{ children: ReactNode }, { erro?: string }> {
  state: { erro?: string } = {};

  static getDerivedStateFromError(e: unknown) {
    return { erro: e instanceof Error ? e.message : String(e) };
  }

  private usarAnterior = async () => {
    const anterior = await kvGet('roteiroAnterior');
    // Sem cópia anterior, apaga só o roteiro: comprovantes, moedas e gastos na fila ficam.
    await kvSet('roteiro', anterior ?? null);
    location.reload();
  };

  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <main className="entrada">
        <h1>Algo deu errado</h1>
        <p>Seus comprovantes e gastos continuam guardados neste aparelho.</p>
        <button type="button" className="btn btn-primario" onClick={() => location.reload()}>Tentar de novo</button>
        <button type="button" className="btn" onClick={() => void this.usarAnterior()}>Voltar à cópia anterior do roteiro</button>
        <p className="legenda">{this.state.erro}</p>
      </main>
    );
  }
}
