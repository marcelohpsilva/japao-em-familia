// Item 16: previsão do dia no cabeçalho (mínima/máxima, vento máximo e condição).
import type { Dia } from '../types';
import { condicao, LIMITE_RAJADA_KMH, nomeCidadeClima, previsaoDisponivelEm, type CacheClima } from '../lib/clima';
import { dateInTz, TZ_JAPAO } from '../lib/time';
import { Icone } from './Icone';

function dataCurta(iso: string) {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

function quando(ms: number) {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: TZ_JAPAO, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms));
}

export function ClimaDia({ dia, clima }: { dia: Dia; clima: CacheClima | null }) {
  const cidade = nomeCidadeClima(dia.mundo);
  if (!cidade) return null;
  const p = clima?.dias[dia.mundo]?.[dia.data];
  if (!p) {
    const hojeReal = dateInTz(Date.now(), TZ_JAPAO);
    const aPartir = previsaoDisponivelEm(dia.data);
    if (dia.data < hojeReal) return null;
    return (
      <p className="clima clima-vazio">
        {hojeReal < aPartir ? `Previsão de ${cidade} disponível a partir de ${dataCurta(aPartir)}` : `Previsão de ${cidade}: abrir com internet para baixar`}
      </p>
    );
  }
  const c = condicao(p.codigo);
  const ventoForte = dia.mundo === 'fuji' && p.rajada >= LIMITE_RAJADA_KMH;
  const velho = Date.now() - clima!.lidoEm > 6 * 60 * 60 * 1000;
  return (
    <div className={`clima ${ventoForte ? 'clima-alerta' : ''}`}>
      <p className="clima-linha">
        <Icone n={c.icone} t={28} />{' '}
        <b>{Math.round(p.min)}° a {Math.round(p.max)}°</b> · {c.texto} · vento até {Math.round(p.vento)} km/h
        {p.rajada > p.vento + 5 ? ` (rajadas ${Math.round(p.rajada)})` : ''}
      </p>
      {ventoForte && (
        <p className="clima-aviso"><Icone n="vento" /> Vento forte em {cidade}: as montanhas-russas grandes podem parar (rajadas ≥ {LIMITE_RAJADA_KMH} km/h).</p>
      )}
      {(velho || clima!.exemplo) && (
        <p className="clima-fonte">{clima!.exemplo ? 'Previsão de exemplo' : `Previsão de ${quando(clima!.lidoEm)} (Open-Meteo)`}</p>
      )}
    </div>
  );
}
