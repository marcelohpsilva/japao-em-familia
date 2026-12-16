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

export interface FotoReal {
  url: string;
  autor: string;
  autorUri?: string;
}

/** Até 5 fotos de um lugar. Os endereços das fotos não são guardados em lugar nenhum. */
export async function fotosDoLugar(chave: string, placeId: string): Promise<FotoReal[]> {
  const { Place } = await carregar(chave);
  const lugar = new Place({ id: placeId });
  await lugar.fetchFields({ fields: ['photos'] });
  const fotos = (lugar.photos ?? []).slice(0, 5).map((f) => ({
    url: f.getURI({ maxWidth: 800 }),
    autor: f.authorAttributions?.[0]?.displayName ?? 'Autor desconhecido',
    autorUri: f.authorAttributions?.[0]?.uri,
  }));
  await somarFotos(fotos.length);
  return fotos;
}

/** Text Search pedindo só o campo id (o mais barato). O resultado precisa ser confirmado por uma pessoa. */
export async function procurarPlaceId(chave: string, texto: string): Promise<string | null> {
  const { Place } = await carregar(chave);
  const r = await Place.searchByText({ textQuery: texto, fields: ['id'], maxResultCount: 1 });
  return r.places[0]?.id ?? null;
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
