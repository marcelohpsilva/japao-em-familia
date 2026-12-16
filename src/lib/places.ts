// Fotos reais dos restaurantes pelo Google Maps JavaScript API (Places, classe nova).
// Regras do Google: nada de cache das fotos, créditos sempre visíveis, só com internet.
// A chave vem da aba Viagem (google_places_key) e é restrita ao endereço do app no Google Cloud.
import { kvGet, kvSet } from './db';

interface FotoPlaces {
  getURI(o: { maxWidth?: number; maxHeight?: number }): string;
  authorAttributions?: { displayName: string; uri?: string }[];
}
interface PlaceObj {
  id: string;
  photos?: FotoPlaces[];
  fetchFields(o: { fields: string[] }): Promise<unknown>;
}
interface PlacesLib {
  Place: {
    new (o: { id: string }): PlaceObj;
    searchByText(o: { textQuery: string; fields: string[]; maxResultCount?: number }): Promise<{ places: { id: string }[] }>;
  };
}

let carga: { chave: string; p: Promise<PlacesLib> } | null = null;

function carregar(chave: string): Promise<PlacesLib> {
  if (carga && carga.chave === chave) return carga.p;
  const p = new Promise<PlacesLib>((ok, erro) => {
    const w = window as unknown as { google?: { maps?: { importLibrary(n: string): Promise<unknown> } } };
    const usar = () => w.google!.maps!.importLibrary('places').then((l) => ok(l as PlacesLib), erro);
    if (w.google?.maps?.importLibrary) return void usar();
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(chave)}&loading=async&v=weekly&language=pt-BR`;
    s.async = true;
    s.onload = () => (w.google?.maps?.importLibrary ? void usar() : erro(new Error('Google Maps não carregou')));
    s.onerror = () => erro(new Error('Google Maps não carregou'));
    document.head.appendChild(s);
  });
  carga = { chave, p };
  p.catch(() => {
    if (carga?.p === p) carga = null;
  });
  return p;
}


/** Erro de limite diário do Google (cota): a galeria some em silêncio. */
const ehCota = (e: unknown) => /quota|limit|exceed|RESOURCE_EXHAUSTED|OVER_QUERY|429/i.test(String((e as { message?: string })?.message ?? e));

export const MAX_FOTOS = 10;

export interface FotoReal {
  autor: string;
  autorUri?: string;
  /** só chama o Google (e conta na cota) quando a foto é de fato mostrada */
  url(): string;
}

/** Marca o dia em que a cota acabou: até meia-noite (UTC) nenhuma galeria tenta de novo. */
export async function cotaEsgotadaHoje(): Promise<boolean> {
  return (await kvGet<string>('placesCotaEsgotada')) === new Date().toISOString().slice(0, 10);
}
export async function marcarCotaEsgotada() {
  await kvSet('placesCotaEsgotada', new Date().toISOString().slice(0, 10));
  window.dispatchEvent(new Event('places-cota'));
}

function memorizar(fn: () => string): () => string {
  let v: string | undefined;
  return () => (v ??= fn());
}

/** Lista até 10 fotos do lugar. Nenhuma imagem é baixada aqui: cada foto só é pedida ao ser mostrada. */
export async function fotosDoLugar(chave: string, placeId: string): Promise<FotoReal[]> {
  try {
    const { Place } = await carregar(chave);
    const lugar = new Place({ id: placeId });
    await lugar.fetchFields({ fields: ['photos'] });
    return (lugar.photos ?? []).slice(0, MAX_FOTOS).map((f) => ({
      autor: f.authorAttributions?.[0]?.displayName ?? 'Autor desconhecido',
      autorUri: f.authorAttributions?.[0]?.uri,
      url: memorizar(() => f.getURI({ maxWidth: 800 })),
    }));
  } catch (e) {
    if (ehCota(e)) await marcarCotaEsgotada();
    throw e;
  }
}

/** Conta uma foto exibida no contador do mês. */
export const contarFoto = () => somarFotos(1);

/** Text Search pedindo só o campo id (o mais barato). O primeiro resultado é usado direto e guardado só neste aparelho. */
export async function procurarPlaceId(chave: string, texto: string): Promise<string | null> {
  try {
    const { Place } = await carregar(chave);
    const r = await Place.searchByText({ textQuery: texto, fields: ['id'], maxResultCount: 1 });
    return r.places[0]?.id ?? null;
  } catch (e) {
    if (ehCota(e)) await marcarCotaEsgotada();
    throw e;
  }
}

// ---------- Só no aparelho: contador do mês e place_id confirmados ----------

const mesAtual = () => new Date().toISOString().slice(0, 7);

export async function lerContador(): Promise<number> {
  const c = await kvGet<{ mes: string; n: number }>('fotosContador');
  return c && c.mes === mesAtual() ? c.n : 0;
}

async function somarFotos(n: number) {
  await kvSet('fotosContador', { mes: mesAtual(), n: (await lerContador()) + n });
  window.dispatchEvent(new Event('fotos-contador'));
}

export const lerPlaceIdsLocais = async () => (await kvGet<Record<string, string>>('placeIds')) ?? {};

export async function confirmarPlaceId(opId: string, placeId: string) {
  await kvSet('placeIds', { ...(await lerPlaceIdsLocais()), [opId]: placeId });
  window.dispatchEvent(new Event('place-ids'));
}

/** Restaurantes cuja galeria a pessoa escondeu ("Fotos erradas? Esconder"). */
export const lerEscondidos = async () => (await kvGet<Record<string, true>>('placeIdsEscondidos')) ?? {};

/** Apaga o place_id guardado aqui e esconde a galeria deste restaurante (vale também para o place_id da planilha). */
export async function esconderLugar(opId: string) {
  const ids = { ...(await lerPlaceIdsLocais()) };
  delete ids[opId];
  await kvSet('placeIds', ids);
  await kvSet('placeIdsEscondidos', { ...(await lerEscondidos()), [opId]: true });
  window.dispatchEvent(new Event('place-ids'));
}
