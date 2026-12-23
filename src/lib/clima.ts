// Item 16: previsão do tempo por dia (temperatura, vento, condição) pelo Open-Meteo:
// grátis, sem chave, sem login. Só vão coordenadas públicas das 3 cidades (nada da família).
// A última previsão fica no IndexedDB (kv:clima) com a data, para usar offline.
import { useEffect, useState } from 'react';
import type { Mundo, Roteiro } from '../types';
import { kvGet, kvSet } from './db';
import { addDays, dateInTz, TZ_JAPAO } from './time';

/** Coordenadas por mundo: Osaka, Kawaguchiko (Fuji) e Tóquio. */
const CIDADES: Partial<Record<Mundo, { nome: string; lat: number; lon: number }>> = {
  osaka: { nome: 'Osaka', lat: 34.69, lon: 135.5 },
  fuji: { nome: 'Kawaguchiko', lat: 35.5, lon: 138.76 },
  toquio: { nome: 'Tóquio', lat: 35.68, lon: 139.76 },
};

/** O Open-Meteo prevê até 16 dias (hoje + 15). */
export const DIAS_DE_PREVISAO = 16;
/** Renova a previsão quando a cópia tiver mais que isso. */
const VALIDADE_MS = 3 * 60 * 60 * 1000;

/**
 * Limite de vento no Fuji-Q: com rajadas a partir daqui as montanhas-russas grandes costumam
 * parar. É uma estimativa (o parque não publica um número); ajustar aqui se a experiência mostrar outro.
 */
export const LIMITE_RAJADA_KMH = 40;

export interface PrevisaoDia {
  min: number;
  max: number;
  vento: number;
  rajada: number;
  codigo: number;
}

export interface CacheClima {
  lidoEm: number;
  /** mundo → data → previsão */
  dias: Partial<Record<Mundo, Record<string, PrevisaoDia>>>;
  exemplo?: boolean;
}

/** Códigos WMO → texto curto e ícone. */
export function condicao(codigo: number): { texto: string; icone: string; nublado: boolean; neve: boolean } {
  if (codigo === 0) return { texto: 'Céu limpo', icone: 'sol', nublado: false, neve: false };
  if (codigo <= 2) return { texto: 'Poucas nuvens', icone: 'parcial', nublado: false, neve: false };
  if (codigo === 3) return { texto: 'Nublado', icone: 'nuvem', nublado: true, neve: false };
  if (codigo <= 48) return { texto: 'Neblina', icone: 'neblina', nublado: true, neve: false };
  if (codigo <= 57) return { texto: 'Garoa', icone: 'chuva', nublado: true, neve: false };
  if (codigo <= 67) return { texto: 'Chuva', icone: 'chuva', nublado: true, neve: false };
  if (codigo <= 77) return { texto: 'Neve', icone: 'neve', nublado: true, neve: true };
  if (codigo <= 82) return { texto: 'Pancadas de chuva', icone: 'chuva', nublado: true, neve: false };
  if (codigo <= 86) return { texto: 'Pancadas de neve', icone: 'neve', nublado: true, neve: true };
  return { texto: 'Tempestade', icone: 'tempestade', nublado: true, neve: false };
}

interface RespostaOpenMeteo {
  daily?: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    wind_speed_10m_max: number[];
    wind_gusts_10m_max: number[];
    weather_code: number[];
  };
}

async function buscarCidade(lat: number, lon: number): Promise<Record<string, PrevisaoDia>> {
  const url =
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${lat}&longitude=${lon}` +
    '&daily=temperature_2m_max,temperature_2m_min,wind_speed_10m_max,wind_gusts_10m_max,weather_code' +
    `&timezone=${encodeURIComponent(TZ_JAPAO)}&forecast_days=${DIAS_DE_PREVISAO}&wind_speed_unit=kmh`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Open-Meteo ${r.status}`);
  const j = (await r.json()) as RespostaOpenMeteo;
  const d = j.daily;
  const out: Record<string, PrevisaoDia> = {};
  if (!d) return out;
  d.time.forEach((data, k) => {
    out[data] = {
      min: d.temperature_2m_min[k],
      max: d.temperature_2m_max[k],
      vento: d.wind_speed_10m_max[k],
      rajada: d.wind_gusts_10m_max[k],
      codigo: d.weather_code[k],
    };
  });
  return out;
}

/** Previsão fictícia e estável para o modo exemplo (?demo=1). */
function previsaoExemplo(roteiro: Roteiro): CacheClima {
  const dias: CacheClima['dias'] = {};
  roteiro.dias.forEach((dia, k) => {
    if (!CIDADES[dia.mundo]) return;
    const frio = dia.mundo === 'fuji' ? -4 : 0;
    (dias[dia.mundo] ??= {})[dia.data] = {
      min: 1 + frio + (k % 3),
      max: 9 + frio + (k % 4),
      vento: dia.mundo === 'fuji' ? 28 : 12 + (k % 5),
      rajada: dia.mundo === 'fuji' ? 46 : 22 + (k % 6),
      codigo: [0, 1, 3, 61, 2, 71][k % 6],
    };
  });
  return { lidoEm: Date.now(), dias, exemplo: true };
}

/** Algum dia da viagem cai dentro da janela de previsão (pelo relógio real, que é o da API)? */
function precisaBuscar(roteiro: Roteiro): boolean {
  const hoje = dateInTz(Date.now(), TZ_JAPAO);
  const limite = addDays(hoje, DIAS_DE_PREVISAO - 1);
  return roteiro.dias.some((d) => CIDADES[d.mundo] && d.data >= hoje && d.data <= limite);
}

/** Primeiro dia (data real) em que a previsão de uma data fica disponível. */
export function previsaoDisponivelEm(data: string): string {
  return addDays(data, -(DIAS_DE_PREVISAO - 1));
}

export function useClima(roteiro: Roteiro | null, demo: boolean, online: boolean): CacheClima | null {
  const [clima, setClima] = useState<CacheClima | null>(null);
  useEffect(() => {
    if (!roteiro) return;
    if (demo) {
      setClima(previsaoExemplo(roteiro));
      return;
    }
    let cancelado = false;
    (async () => {
      const salvo = await kvGet<CacheClima>('clima');
      if (salvo && !salvo.exemplo && !cancelado) setClima(salvo);
      const velho = !salvo || salvo.exemplo || Date.now() - salvo.lidoEm > VALIDADE_MS;
      if (!online || !velho || !precisaBuscar(roteiro)) return;
      try {
        const mundos = [...new Set(roteiro.dias.map((d) => d.mundo))].filter((m) => CIDADES[m]);
        const partes = await Promise.all(mundos.map(async (m) => [m, await buscarCidade(CIDADES[m]!.lat, CIDADES[m]!.lon)] as const));
        const novo: CacheClima = { lidoEm: Date.now(), dias: Object.fromEntries(partes) };
        await kvSet('clima', novo);
        if (!cancelado) setClima(novo);
      } catch {
        /* sem previsão nova: fica a última guardada */
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [roteiro, demo, online]);
  return clima;
}

export function nomeCidadeClima(mundo: Mundo): string | undefined {
  return CIDADES[mundo]?.nome;
}
