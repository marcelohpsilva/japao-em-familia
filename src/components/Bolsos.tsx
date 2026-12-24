// Os bolsos do dia: tempo, dinheiro, mochila, comida, hotel e "se a gente se perder" numa faixa só.
// Cada um mostra o que importa sem abrir; o toque abre a folha completa.
import { useState } from 'react';
import type { Dia, Roteiro } from '../types';
import type { Carteira } from '../lib/carteira';
import type { CoisaParaLevar } from '../lib/levar';
import { condicao, type CacheClima } from '../lib/clima';
import { fmtIenes } from '../lib/comparador';
import { blocosDoDia, diaDeParqueSemBlocos } from '../lib/gastronomia';
import { hotelDaNoite } from '../lib/seperder';
import { useStore } from '../lib/store';
import { useUi } from '../lib/ui';
import { CarteiraDia } from './CarteiraDia';
import { ClimaDia } from './ClimaDia';
import { Icone } from './Icone';
import { LevarHoje } from './LevarHoje';
import { Folha } from './Overlays';

type Aberto = 'tempo' | 'dinheiro' | 'levar' | 'hotel' | null;

export function Bolsos({ roteiro, dia, clima, carteira, levar, parque, onPerder }: {
  roteiro: Roteiro;
  dia: Dia;
  clima: CacheClima | null;
  carteira: Carteira;
  levar: CoisaParaLevar[];
  /** dia de parque de diversões */
  parque: boolean;
  onPerder(): void;
}) {
  const ui = useUi();
  const { feitos } = useStore();
  const [aberto, setAberto] = useState<Aberto>(null);
  const p = clima?.dias[dia.mundo]?.[dia.data];
  const c = p && condicao(p.codigo);
  const hotel = hotelDaNoite(roteiro, dia);
  const prontas = levar.filter((l) => feitos[l.chave]).length;
  const refeicoes = blocosDoDia(roteiro, dia.data, feitos);
  const faltaComer = refeicoes.filter((b) => b.estado !== 'comido' && b.estado !== 'reservado').length;

  // Em dia de parque a família pode se separar: o botão fica na frente, sem precisar rolar.
  const perdidos = (
    <button type="button" onClick={onPerder} className="bolso-sos">
      <Icone n="sos" />
      <b>Perdidos?</b>
      <small>o que fazer</small>
    </button>
  );

  const jogar = (
    <button type="button" onClick={() => ui.abrirJogo(parque ? 'montanha' : dia.mundo === 'voo' ? 'placas' : 'menu')} className="bolso-jogo">
      <Icone n="jogo" />
      <b>{parque ? 'Na fila?' : dia.mundo === 'voo' ? 'No avião?' : 'Jogar'}</b>
      <small>{parque ? 'montanha-russa' : dia.mundo === 'voo' ? 'treine as placas' : 'com o Musubi'}</small>
    </button>
  );

  return (
    <>
      <div className="bolsos" role="group" aria-label="Do dia">
        {parque && perdidos}
        {parque && jogar}
        {dia.mundo !== 'voo' && (
          <button type="button" onClick={() => setAberto('tempo')}>
            <Icone n={c?.icone ?? 'parcial'} />
            <b>{p ? `${Math.round(p.min)}° a ${Math.round(p.max)}°` : 'Tempo'}</b>
            <small>{c?.texto ?? 'sem previsão'}</small>
          </button>
        )}
        {levar.length > 0 && (
          <button type="button" onClick={() => setAberto('levar')} className={prontas === levar.length ? 'ok' : ''}>
            <Icone n="mochila" />
            <b>{prontas} de {levar.length}</b>
            <small>na mochila</small>
          </button>
        )}
        <button type="button" onClick={() => setAberto('dinheiro')}>
          <Icone n="dinheiro" />
          <b>{fmtIenes(carteira.total)}</b>
          <small>em dinheiro</small>
        </button>
        {(refeicoes.length > 0 || diaDeParqueSemBlocos(roteiro, dia.data)) && (
          <button type="button" onClick={() => ui.abrirComer(dia.data)} className={refeicoes.length > 0 && !faltaComer ? 'ok' : ''}>
            <Icone n="refeicao" />
            <b>Comer</b>
            <small>{refeicoes.length ? (faltaComer ? `${faltaComer} ${faltaComer === 1 ? 'refeição' : 'refeições'}` : 'tudo certo') : 'no parque'}</small>
          </button>
        )}
        {!parque && perdidos}
        {!parque && jogar}
        {hotel && (
          <button type="button" onClick={() => setAberto('hotel')}>
            <Icone n="hotel" />
            <b>Hotel</b>
            <small>desta noite</small>
          </button>
        )}
      </div>
      <Folha aberta={aberto === 'tempo'} onFechar={() => setAberto(null)} titulo="Previsão do tempo">
        <h2>Tempo do dia</h2>
        <ClimaDia dia={dia} clima={clima} />
      </Folha>
      <Folha aberta={aberto === 'dinheiro'} onFechar={() => setAberto(null)} titulo="Dinheiro do dia">
        <h2>Dinheiro em espécie</h2>
        <CarteiraDia carteira={carteira} />
      </Folha>
      <Folha aberta={aberto === 'levar'} onFechar={() => setAberto(null)} titulo="O que levar">
        <h2>Na mochila</h2>
        <LevarHoje coisas={levar} />
      </Folha>
      <Folha aberta={aberto === 'hotel'} onFechar={() => setAberto(null)} titulo="Hotel desta noite">
        <h2>Hotel desta noite</h2>
        <p className="perder-grande">{hotel?.nome}</p>
        {hotel?.endereco_jp && (
          <>
            <p className="perder-jp" lang="ja">{hotel.endereco_jp}</p>
            <button type="button" className="btn btn-primario" onClick={() => ui.abrirTaxi({ titulo: hotel.nome, endereco_jp: hotel.endereco_jp })}>
              <Icone n="taxi" /> Mostrar ao taxista
            </button>
          </>
        )}
      </Folha>
    </>
  );
}
