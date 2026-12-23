// Cartão do restaurante (G5) e a versão compacta usada na folha do dia (G4).
import { useEffect, useState } from 'react';
import type { OpcaoGastro, PratoGastro } from '../types';
import { useCambio } from '../lib/cambio';
import { fmtCad, fmtIenes } from '../lib/comparador';
import { alertaDaOpcao, pedirSemPicante, ROTULO_REFEICAO } from '../lib/gastronomia';
import { buscarFoto, corDoPrato, type ResultadoFoto } from '../lib/fotos';
import { Folha } from './Overlays';
import { Moeda } from './Art';
import { FotosReais } from './FotosReais';
import { useGastroAcoes } from '../lib/gastroAcoes';
import { useStore } from '../lib/store';
import { blocosDoDia } from '../lib/gastronomia';
import { Icone } from './Icone';

/** "~¥ 1.500 (C$ 12,98) por pessoa". Sem preço, sem linha. */
function Preco({ jpy }: { jpy?: number }) {
  const cambio = useCambio();
  if (!jpy) return null;
  return (
    <span className="gastro-preco">
      ~{fmtIenes(jpy)} <small>({fmtCad(jpy, cambio)}) por pessoa</small>
    </span>
  );
}

export function EtiquetaMoedas({ moedas }: { moedas: number }) {
  return (
    <span className="gastro-moedas" aria-label={`Vale ${moedas} moedas`}>
      <Moeda size={16} /> {moedas}
    </span>
  );
}

/** "Comi aqui!" e "Vamos aqui" de uma opção (G6 e G7). */
export function BotoesDaOpcao({ op, escolhida }: { op: OpcaoGastro; escolhida: boolean }) {
  const a = useGastroAcoes();
  return (
    <div className="gastro-acoes">
      <button type="button" className="btn-mini btn-comi" onClick={(e) => a.comiAqui(op, e.currentTarget)}>
        <Icone n="refeicao" t={18} /> Comi aqui! <b>+{op.moedas}</b>
      </button>
      {escolhida ? (
        <button type="button" className="btn-mini btn-vamos on" aria-pressed="true" onClick={() => a.desfazerVamos(op.data, op.refeicao)}>
          <Icone n="feito" t={16} /> Escolhido (desfazer)
        </button>
      ) : (
        <button type="button" className="btn-mini btn-vamos" aria-pressed="false" onClick={() => a.vamosAqui(op)}>
          <Icone n="encontro" t={18} /> Vamos aqui
        </button>
      )}
    </div>
  );
}

/** Cartão compacto: toque abre o cartão completo. */
export function OpcaoCompacta({ op, onAbrir, escolhida = false }: { op: OpcaoGastro; onAbrir(): void; escolhida?: boolean }) {
  const alerta = alertaDaOpcao(op);
  return (
    <li className={`gastro-op cartao-toy ${op.ordem === 1 ? 'gastro-top' : ''}`}>
      {op.ordem === 1 && <span className="gastro-faixa"><Icone n="estrela" t={14} /> Mais recomendado</span>}
      <button type="button" className="gastro-op-corpo" onClick={onAbrir}>
        <span className="gastro-nome">{op.nome}</span>
        <span className="gastro-sub">{[op.area, op.cozinha].filter(Boolean).join(' · ')}</span>
        <span className="gastro-linha">
          <Preco jpy={op.preco_pessoa_jpy} />
          {op.nota && <span className="gastro-nota"><Icone n="estrela" t={14} /> {op.nota}</span>}
          <EtiquetaMoedas moedas={op.moedas} />
        </span>
        {alerta && <span className="gastro-alerta"><Icone n="importante" t={16} /> {alerta}</span>}
        <span className="gastro-ver">Ver detalhes e pratos</span>
      </button>
      <BotoesDaOpcao op={op} escolhida={escolhida} />
    </li>
  );
}

function FotoPrato({ prato, cozinha }: { prato: PratoGastro; cozinha?: string }) {
  const [foto, setFoto] = useState<ResultadoFoto | null>(null);
  useEffect(() => {
    let vivo = true;
    if (!prato.wiki) {
      setFoto({ estado: 'sem_foto' });
      return;
    }
    setFoto(null);
    void buscarFoto(prato.wiki, cozinha).then((r) => vivo && setFoto(r));
    return () => {
      vivo = false;
    };
  }, [prato.wiki, cozinha]);
  if (foto?.estado === 'achou') {
    return <img className="gastro-foto" src={foto.url} alt={`Foto ilustrativa: ${prato.nome}`} loading="lazy" onError={() => setFoto({ estado: 'sem_foto' })} />;
  }
  return (
    <span className="gastro-foto gastro-foto-vazia" style={{ background: corDoPrato(prato.nome) }} role="img" aria-label={prato.nome}>
      {foto === null ? '…' : prato.nome}
    </span>
  );
}

const PRATOS_VISIVEIS = 3;

/** Os 3 primeiros pratos; o resto do cardápio abre com o botão. */
function ListaPratos({ op }: { op: OpcaoGastro }) {
  const [todos, setTodos] = useState(false);
  // Outro restaurante: volta a mostrar só os 3 primeiros pratos.
  useEffect(() => setTodos(false), [op.id]);
  if (!op.pratos.length) return null;
  const lista = todos ? op.pratos : op.pratos.slice(0, PRATOS_VISIVEIS);
  return (
    <>
      <h3 className="gastro-pratos-titulo">Pratos para pedir</h3>
      <ul className="gastro-pratos">
        {lista.map((p) => (
          <li key={p.nome}>
            <FotoPrato prato={p} cozinha={op.cozinha} />
            <b>{p.nome}</b>
            {p.desc && <small>{p.desc}</small>}
          </li>
        ))}
      </ul>
      {op.pratos.length > PRATOS_VISIVEIS && (
        <button type="button" className="btn-mini gastro-fora" aria-expanded={todos} onClick={() => setTodos((v) => !v)}>
          {todos ? 'Mostrar só os 3 primeiros' : `Ver cardápio completo (+${op.pratos.length - PRATOS_VISIVEIS})`}
        </button>
      )}
      <p className="legenda">Foto ilustrativa do prato · Wikipédia</p>
    </>
  );
}

export function CartaoRestaurante({ op, onFechar }: { op: OpcaoGastro | null; onFechar(): void }) {
  const { roteiro, feitos } = useStore();
  // Guarda o último restaurante para o texto não sumir durante a animação de fechar.
  const [ultimo, setUltimo] = useState<OpcaoGastro | null>(op);
  useEffect(() => {
    if (op) setUltimo(op);
  }, [op]);
  const o = op ?? ultimo;
  const alerta = o ? alertaDaOpcao(o) : undefined;
  const bloco = o && roteiro ? blocosDoDia(roteiro, o.data, feitos).find((b) => b.refeicao === o.refeicao) : undefined;
  return (
    <Folha aberta={!!op} onFechar={onFechar} titulo={o?.nome ?? 'Restaurante'}>
      {o && (
        <div className="gastro-cartao">
          <p className="gastro-contexto">
            {ROTULO_REFEICAO[o.refeicao]}
            {o.hora ? ` · ${o.hora}` : ''}
          </p>
          <h2 className="gastro-titulo">{o.nome}</h2>
          <p className="gastro-sub">{[o.area, o.cozinha].filter(Boolean).join(' · ')}</p>
          {o.por_que && <p className="gastro-porque">{o.por_que}</p>}
          <ul className="gastro-fatos">
            {o.preco_pessoa_jpy && (
              <li>
                <span>Preço</span>
                <Preco jpy={o.preco_pessoa_jpy} />
              </li>
            )}
            {o.nota && (
              <li>
                <span>Nota</span>
                <b><Icone n="estrela" t={14} /> {o.nota}</b>
              </li>
            )}
            {o.reserva && (
              <li>
                <span>Reserva</span>
                <b>{o.reserva}</b>
              </li>
            )}
            <li>
              <span>Moedas</span>
              <EtiquetaMoedas moedas={o.moedas} />
            </li>
          </ul>
          {alerta && <p className="gastro-alerta"><Icone n="importante" t={16} /> {alerta}</p>}
          {pedirSemPicante(o) && <p className="gastro-picante"><Icone n="pimenta" t={18} /> Pedir sem picante (a Julia e a Fernanda evitam pimenta).</p>}

          <ListaPratos op={o} />

          {bloco?.estado !== 'comido' && <BotoesDaOpcao op={o} escolhida={bloco?.escolhidoId === o.id} />}
          {bloco?.estado === 'comido' && <p className="gastro-reservado"><Icone n="refeicao" t={18} /> {bloco.comidoId === o.id ? 'Vocês comeram aqui.' : 'Esta refeição já foi anotada.'}</p>}

          {op && <FotosReais op={o} />}

          {o.link_maps && (
            <div className="gastro-botoes">
              <a className="btn btn-primario" href={o.link_maps} target="_blank" rel="noreferrer">
                <Icone n="mapa" /> Abrir no Google Maps
              </a>
              <a className="btn" href={o.link_maps} target="_blank" rel="noreferrer">
                <Icone n="camera" /> Ver fotos reais deste lugar
              </a>
            </div>
          )}
          {o.fonte && <p className="legenda">Fonte: {o.fonte}</p>}
        </div>
      )}
    </Folha>
  );
}
