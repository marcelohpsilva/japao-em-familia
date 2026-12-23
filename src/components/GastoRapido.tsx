import { useState } from 'react';
import { useStore } from '../lib/store';
import { useCambio } from '../lib/cambio';
import { agora, dateInTz, formatDia, TZ_JAPAO } from '../lib/time';
import { CATEGORIAS, valorCad, type Forma, type Gasto } from '../lib/gastos';
import { useUi } from '../lib/ui';
import { Folha } from './Overlays';
import { Icone } from './Icone';
import { Moeda } from './Art';

const cad = (n: number) => `CAD ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const iene = (n: number) => `¥ ${n.toLocaleString('pt-BR')}`;

export function GastoRapido() {
  const s = useStore();
  const ui = useUi();
  const cambio = useCambio();
  const [aberta, setAberta] = useState(false);
  const [valor, setValor] = useState('');
  const [natureza, setNatureza] = useState<string>(CATEGORIAS[0][0]);
  const [forma, setForma] = useState<Forma>('dinheiro');
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);
  const ienes = Number(valor.replace(/\D/g, ''));

  const enviar = () => {
    setEnviando(true);
    return s.enviarGastos(true).then((r) => {
      setEnviando(false);
      ui.aviso(r.ok ? 'Gravado na Financas 2.0' : r.motivo);
    });
  };

  const salvar = () => {
    if (!ienes || enviando) return;
    const rotulo = CATEGORIAS.find(([n]) => n === natureza)![1];
    const g: Gasto = {
      uid: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      data: dateInTz(agora(), TZ_JAPAO),
      ienes,
      cambio: cambio.jpyPorCad,
      natureza,
      forma,
      descricao: nota.trim() || `${rotulo} no Japão`,
      quem: s.usuario?.nome,
    };
    setValor('');
    setNota('');
    setAberta(false);
    // lancarGasto e enviarGastos começam neste toque: a janela do Google precisa dele.
    const guardado = s.lancarGasto(g);
    void s.enviarGastos(true, guardado).then((r) => ui.aviso(r.ok ? `${iene(g.ienes)} gravado na Financas 2.0` : r.motivo));
  };

  return (
    <>
      <button type="button" className="btn-gasto" onClick={() => setAberta(true)} aria-label="Lançar gasto em ienes">
        <Moeda size={46} /><span className="btn-gasto-sinal" aria-hidden="true">+¥</span>{s.gastos.length > 0 && <span className="btn-gasto-fila">{s.gastos.length}</span>}
      </button>
      <Folha aberta={aberta} onFechar={() => setAberta(false)} titulo="Gasto rápido">
        <div className="detalhe gasto">
          <h2>Gasto rápido</h2>
          <label className="gasto-valor">
            <span>¥</span>
            <input inputMode="numeric" autoFocus placeholder="0" value={valor} onChange={(e) => setValor(e.target.value)} aria-label="Valor em ienes" />
          </label>
          <p className="legenda">{ienes ? cad(ienes / cambio.jpyPorCad) : ' '}</p>
          <div className="gasto-opcoes" role="radiogroup" aria-label="Categoria">
            {CATEGORIAS.map(([n, r, ic]) => (
              <button key={n} type="button" role="radio" aria-checked={natureza === n} className={natureza === n ? 'on' : ''} onClick={() => setNatureza(n)}><Icone n={ic} t={18} /> {r}</button>
            ))}
          </div>
          <div className="gasto-opcoes" role="radiogroup" aria-label="Forma de pagamento">
            {([['dinheiro', 'Dinheiro', 'dinheiro'], ['wise', 'Wise', 'documento']] as const).map(([f, r, ic]) => (
              <button key={f} type="button" role="radio" aria-checked={forma === f} className={forma === f ? 'on' : ''} onClick={() => setForma(f)}><Icone n={ic} t={18} /> {r}</button>
            ))}
          </div>
          <p className="legenda">Cartão de crédito não se lança aqui: já entra pelo banco.</p>
          <input className="gasto-nota" placeholder="Descrição (opcional)" value={nota} onChange={(e) => setNota(e.target.value)} aria-label="Descrição" />
          <button type="button" className="btn btn-primario btn-grande" disabled={!ienes} onClick={salvar}>Guardar</button>
          {s.gastos.length > 0 && (
            <section className="pendencia-box">
              <p className="pendencia-titulo">A enviar ({s.gastos.length})</p>
              <ul className="lista-pagar">
                {s.gastos.map((g) => (
                  <li key={g.uid}>
                    <span className="pagar-item">{g.descricao}<small> · {formatDia(g.data)}</small></span>
                    <span className="pagar-valor">{iene(g.ienes)}<small>{cad(valorCad(g))}</small></span>
                    <button type="button" className="btn-mini" onClick={() => confirm('Apagar este gasto?') && void s.descartarGasto(g.uid)} aria-label="Apagar"><Icone n="fechar" t={16} /></button>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn btn-primario" disabled={!s.online || enviando} onClick={() => void enviar()}>
                {enviando ? 'Enviando…' : s.online ? 'Enviar agora' : 'Sem internet'}
              </button>
            </section>
          )}
        </div>
      </Folha>
    </>
  );
}
