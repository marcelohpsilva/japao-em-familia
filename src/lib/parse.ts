// Converte as abas da planilha Roteiro (linhas cruas da Sheets API) no formato do app.
// O app acha as colunas pelo nome do cabeçalho, então a ordem pode mudar.
import type { Contato, Dia, Item, OpcaoGastro, PratoGastro, Refeicao, Roteiro, StatusGastro, Viagem } from '../types';

type Cell = string | number | boolean | null | undefined;

/** Número de série do Sheets (dias desde 30/12/1899) → "AAAA-MM-DD". */
function serialToDate(n: number): string {
  const ms = Date.UTC(1899, 11, 30) + Math.floor(n) * 86400000;
  return new Date(ms).toISOString().slice(0, 10);
}

/** Fração do dia do Sheets → "HH:MM". */
function serialToTime(n: number): string {
  const totalMin = Math.round((n - Math.floor(n)) * 24 * 60);
  const h = Math.floor(totalMin / 60) % 24;
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function str(v: Cell): string {
  if (v === null || v === undefined) return '';
  return String(v).trim();
}

export function normData(v: Cell): string {
  if (typeof v === 'number') return serialToDate(v);
  const s = str(v);
  const br = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (br) return `${br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}`;
  return s.slice(0, 10);
}

export function normHora(v: Cell): string {
  if (typeof v === 'number') return serialToTime(v);
  const s = str(v);
  const m = s.match(/^(\d{1,2}):(\d{2})/);
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
}

function normNum(v: Cell): number | undefined {
  if (typeof v === 'number') return v;
  const s = str(v).replace(/[^\d,.-]/g, '');
  if (!s) return undefined;
  const n = Number(s.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
}

/** Número decimal com vírgula ou ponto ("115,6", "115.6", "1.234,5", "1,234.5"). Inválido ou ≤ 0 = undefined. */
export function numeroDecimal(v: Cell): number | undefined {
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : undefined;
  let s = str(v).replace(/[^\d,.-]/g, '');
  if (!s) return undefined;
  const virgula = s.lastIndexOf(',');
  const ponto = s.lastIndexOf('.');
  if (virgula >= 0 && ponto >= 0) {
    // O separador que vem por último é o decimal; o outro é de milhar.
    s = virgula > ponto ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (virgula >= 0) {
    s = s.replace(',', '.');
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function simNao(v: Cell): boolean {
  if (typeof v === 'boolean') return v;
  return str(v).toLowerCase() === 'sim';
}

function opt(v: Cell): string | undefined {
  const s = str(v);
  return s ? s : undefined;
}

/** Linhas → objetos com as chaves do cabeçalho (linha 1). */
export function rowsToObjects(rows: Cell[][]): Record<string, Cell>[] {
  if (!rows.length) return [];
  const header = rows[0].map((h) => str(h).toLowerCase());
  return rows
    .slice(1)
    .filter((r) => r.some((c) => str(c) !== ''))
    .map((r) => {
      const o: Record<string, Cell> = {};
      header.forEach((h, i) => {
        if (h) o[h] = r[i];
      });
      return o;
    });
}

export function parseRoteiro(abas: Record<string, Cell[][]>): Roteiro {
  const kv: Record<string, Cell> = {};
  for (const o of rowsToObjects(abas['Viagem'] ?? [])) kv[str(o.chave)] = o.valor;

  const viagem: Viagem = {
    nome_viagem: str(kv.nome_viagem) || 'Japão em Família',
    embarque_data: normData(kv.embarque_data),
    embarque_hora: normHora(kv.embarque_hora),
    embarque_fuso: str(kv.embarque_fuso) || 'America/Vancouver',
    inicio_japao: normData(kv.inicio_japao),
    fim_viagem: normData(kv.fim_viagem),
    moeda_local: str(kv.moeda_local) || 'JPY',
    versao_export: normData(kv.versao_export),
    cambio_jpy_cad: numeroDecimal(kv.cambio_jpy_cad),
    google_places_key: opt(kv.google_places_key),
    cambio_data: kv.cambio_data !== undefined && str(kv.cambio_data) ? normData(kv.cambio_data) : undefined,
  };

  const dias: Dia[] = rowsToObjects(abas['Dias'] ?? []).map((o) => ({
    data: normData(o.data),
    mundo: (str(o.mundo).toLowerCase() || 'osaka') as Dia['mundo'],
    fase: normNum(o.fase) ?? 0,
    titulo: str(o.titulo),
    tipo_dia: str(o.tipo_dia) as Dia['tipo_dia'],
    parque: opt(o.parque),
    hotel: str(o.hotel),
    resumo: str(o.resumo),
    dica_do_dia: opt(o.dica_do_dia),
    status_dia: str(o.status_dia) as Dia['status_dia'],
  }));

  const itens: Item[] = rowsToObjects(abas['Itens'] ?? []).map((o, ordem) => ({
    id: str(o.id),
    ordem,
    data: normData(o.data),
    hora_inicio: normHora(o.hora_inicio) || undefined,
    hora_fim: normHora(o.hora_fim) || undefined,
    fuso: opt(o.fuso),
    tipo: (str(o.tipo) || 'livre') as Item['tipo'],
    titulo: str(o.titulo),
    descricao: opt(o.descricao),
    local: opt(o.local),
    endereco_jp: opt(o.endereco_jp),
    link_maps: opt(o.link_maps),
    link_oficial: opt(o.link_oficial),
    linha: opt(o.linha),
    codigo_linha: opt(o.codigo_linha),
    saida_estacao: opt(o.saida_estacao),
    baldeacao_info: opt(o.baldeacao_info),
    aviso: opt(o.aviso),
    gatilho: opt(o.gatilho)?.toLowerCase(),
    ponto_encontro: opt(o.ponto_encontro),
    levar: opt(o.levar),
    de: opt(o.de),
    para: opt(o.para),
    duracao_min: normNum(o.duracao_min),
    como_pagar: opt(o.como_pagar) as Item['como_pagar'],
    status: (str(o.status).toLowerCase() || 'a_confirmar') as Item['status'],
    grupo_opcoes: opt(o.grupo_opcoes),
    custo_previsto_jpy: normNum(o.custo_previsto_jpy),
    pago: o.pago === undefined || str(o.pago) === '' ? undefined : simNao(o.pago),
    comprovante: opt(o.comprovante),
    codigo_reserva: opt(o.codigo_reserva),
    critico: simNao(o.critico),
    lembrete_min: normNum(o.lembrete_min),
    notas: opt(o.notas),
    deslocamento_proximo: opt(o.deslocamento_proximo),
    taxi_min: normNum(o.taxi_min),
    taxi_jpy: normNum(o.taxi_jpy),
    publico_min: normNum(o.publico_min),
    publico_jpy: normNum(o.publico_jpy),
    publico_rota: opt(o.publico_rota),
  }));

  const contatos: Contato[] = rowsToObjects(abas['Contatos'] ?? []).map((o) => ({
    nome: str(o.nome),
    tipo: (str(o.tipo) || 'servico') as Contato['tipo'],
    telefone: opt(o.telefone),
    endereco_jp: opt(o.endereco_jp),
    link_maps: opt(o.link_maps),
    notas: opt(o.notas),
  }));

  const diasValidos = [...dias];
  diasValidos.sort((a, b) => a.data.localeCompare(b.data));
  const gastronomia = parseGastronomia(abas['Gastronomia'] ?? []);
  return limparRoteiro({ viagem, dias: diasValidos, itens: itens.filter((i) => i.id || i.titulo).map((i) => (i.id ? i : { ...i, id: `linha-${(i.ordem ?? 0) + 2}` })), contatos, gastronomia });
}

const MOEDAS_POR_ORDEM = [30, 20, 10];

function semAcento(v: Cell): string {
  return str(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function refeicaoDe(v: Cell): Refeicao | null {
  const t = semAcento(v);
  if (/padaria|cafe|lanche/.test(t)) return 'padaria';
  if (/almoc/.test(t)) return 'almoco';
  if (/jant|janta/.test(t)) return 'janta';
  return null;
}

/**
 * Aba Gastronomia (lida com FORMATTED_VALUE, então vem tudo como texto pt-BR).
 * As colunas são achadas pelo cabeçalho; linha sem id, data ou refeição válidos é ignorada.
 * Status "descartado" nunca aparece. Preço e nota vazios continuam vazios.
 */
export function parseGastronomia(rows: Cell[][]): OpcaoGastro[] {
  const out: OpcaoGastro[] = [];
  for (const o of rowsToObjects(rows)) {
    const refeicao = refeicaoDe(o.refeicao);
    const id = str(o.id);
    const data = normData(o.data);
    if (!id || !refeicao || !/^\d{4}-\d{2}-\d{2}$/.test(data)) continue;
    const statusBruto = semAcento(o.status);
    if (statusBruto === 'descartado') continue;
    const status: StatusGastro = statusBruto === 'escolhido' || statusBruto === 'comido' ? statusBruto : 'sugestao';
    const ordem = normNum(o.ordem) ?? 99;
    const pratos: PratoGastro[] = [];
    // prato1..N: lê quantos houver, em ordem numérica (hoje a aba tem até 6).
    const numeros = Object.keys(o)
      .map((k) => /^prato(\d+)$/.exec(k)?.[1])
      .filter((n): n is string => !!n)
      .map(Number)
      .sort((a, b) => a - b);
    for (const n of numeros) {
      const nome = opt(o[`prato${n}`]);
      if (!nome) continue;
      pratos.push({ nome, desc: opt(o[`prato${n}_desc`]), wiki: opt(o[`prato${n}_foto_wiki`]) });
    }
    out.push({
      id,
      data,
      refeicao,
      hora: normHora(o.hora) || undefined,
      ordem,
      moedas: normNum(o.moedas) ?? MOEDAS_POR_ORDEM[ordem - 1] ?? 10,
      nome: str(o.nome),
      area: opt(o.area),
      cozinha: opt(o.cozinha),
      por_que: opt(o.por_que),
      preco_pessoa_jpy: normNum(o.preco_pessoa_jpy),
      nota: opt(o.nota),
      reserva: opt(o.reserva),
      alerta: opt(o.alerta),
      link_maps: opt(o.link_maps),
      pratos,
      fonte: opt(o.fonte),
      substitui_grupo: opt(o.substitui_grupo),
      status,
      place_id: opt(o.place_id),
    });
  }
  return out;
}

const DATA_OK = /^\d{4}-\d{2}-\d{2}$/;

export function dataValida(d: unknown): d is string {
  if (typeof d !== 'string' || !DATA_OK.test(d)) return false;
  const t = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
}

function fusoValido(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function horaValida(h: string | undefined): boolean {
  return !h || /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
}

function mundoValido(m: unknown): Dia['mundo'] {
  const t = semAcento(String(m ?? ''));
  if (t === 'tokyo') return 'toquio';
  return t === 'fuji' || t === 'toquio' || t === 'voo' ? t : 'osaka';
}

/**
 * Última barreira antes das telas (vale para a planilha e para a cópia do aparelho):
 * um valor digitado errado nunca pode derrubar o app. Corrige ou ignora e registra o aviso.
 * Itens "descartado" não aparecem em lugar nenhum.
 */
export function limparRoteiro(r: Roteiro): Roteiro {
  const avisos = new Set(r.avisos ?? []);
  const dias: Dia[] = [];
  for (const d of r.dias ?? []) {
    if (dataValida(d.data)) dias.push({ ...d, mundo: mundoValido(d.mundo) });
    else avisos.add(`Aba Dias: data inválida "${d.data}" (linha ignorada).`);
  }
  const itens: Item[] = [];
  for (const i of r.itens ?? []) {
    if (i.status === 'descartado') continue;
    if (!dataValida(i.data)) {
      avisos.add(`Item ${i.id}: data inválida "${i.data}" (item ignorado).`);
      continue;
    }
    const limpo = { ...i };
    if (limpo.fuso && !fusoValido(limpo.fuso)) {
      avisos.add(`Item ${i.id}: fuso inválido "${limpo.fuso}" (usei o fuso padrão).`);
      delete limpo.fuso;
    }
    for (const c of ['hora_inicio', 'hora_fim'] as const) {
      if (!horaValida(limpo[c])) {
        avisos.add(`Item ${i.id}: ${c} inválida "${limpo[c]}" (ignorada).`);
        delete limpo[c];
      }
    }
    itens.push(limpo);
  }
  const datas = dias.map((d) => d.data).sort();
  const japao = dias.filter((d) => d.mundo !== 'voo').map((d) => d.data).sort();
  const viagem = { ...r.viagem };
  const corrigir = (campo: 'embarque_data' | 'inicio_japao' | 'fim_viagem', reserva: string | undefined) => {
    if (dataValida(viagem[campo])) return;
    avisos.add(`Aba Viagem: ${campo} vazio ou inválido (usei a data da aba Dias).`);
    viagem[campo] = reserva ?? '2026-12-27';
  };
  corrigir('embarque_data', datas[0]);
  corrigir('inicio_japao', japao[0]);
  corrigir('fim_viagem', datas[datas.length - 1]);
  if (!fusoValido(viagem.embarque_fuso)) {
    avisos.add(`Aba Viagem: embarque_fuso inválido "${viagem.embarque_fuso}" (usei America/Vancouver).`);
    viagem.embarque_fuso = 'America/Vancouver';
  }
  return {
    ...r,
    viagem,
    dias,
    itens,
    contatos: r.contatos ?? [],
    gastronomia: r.gastronomia?.filter((g) => (g.status as string) !== 'descartado' && dataValida(g.data)),
    avisos: [...avisos],
  };
}
