// Abre um documento e separa os ingressos que há dentro dele.
//
// O iPhone só mostra a primeira página de um PDF embutido, e vários sites mandam um PDF só com os
// ingressos da família toda. Aqui cada página vira imagem e cada QR code vira um ingresso.
// Tudo acontece no aparelho, sem internet; nada é enviado para fora.
import type { PDFPageProxy } from 'pdfjs-dist';

export interface LinkPagina { href: string; x: number; y: number; w: number; h: number } // em % da página
export interface Pagina { url: string; largura: number; altura: number; links: LinkPagina[] }
export interface Ingresso {
  /** QR code ampliado e o trecho da página em volta dele (nome, tipo, data) */
  qr?: string;
  trecho?: string;
  /** ingresso que só existe on-line (ex.: Klook, que gera o QR na hora) */
  link?: { href: string; rotulo: string };
}
export interface Documento { paginas: Pagina[]; ingressos: Ingresso[] }

interface Caixa { x: number; y: number; l: number; dados: string } // em % da largura da página

const LARGURA = 1500;
const MAX_PAGINAS_QR = 10;

/** Links que são, cada um, o ingresso de uma pessoa. */
const LINK_INGRESSO = /klook\.com\/.*\/dynamic_url\?/i;

function tela(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  return { c, g };
}

/** Vira endereço de imagem e devolve a memória do canvas (o iPhone tem limite baixo). */
async function imagem(c: HTMLCanvasElement, tipo = 'image/jpeg'): Promise<string> {
  const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, tipo, 0.88));
  c.width = c.height = 0;
  if (!b) throw new Error('Sem memória para mostrar o documento');
  return URL.createObjectURL(b);
}

/** Todos os QR codes da imagem. */
async function acharQrs(g: CanvasRenderingContext2D, w: number, h: number): Promise<Caixa[]> {
  const [{ prepareZXingModule, readBarcodes }, wasm] = await Promise.all([import('zxing-wasm/reader'), import('zxing-wasm/reader/zxing_reader.wasm?url')]);
  // O leitor vem junto do app: por padrão ele seria baixado de outro site, e não funcionaria sem internet.
  prepareZXingModule({ overrides: { locateFile: (f: string, pasta: string) => (f.endsWith('.wasm') ? wasm.default : pasta + f) } });
  const lidos = await readBarcodes(g.getImageData(0, 0, w, h), { formats: ['QRCode'], tryHarder: true, maxNumberOfSymbols: 20 });
  return lidos
    .filter((r) => r.isValid)
    .map((r) => {
      const p = [r.position.topLeft, r.position.topRight, r.position.bottomLeft, r.position.bottomRight];
      const x = Math.min(...p.map((q) => q.x));
      const y = Math.min(...p.map((q) => q.y));
      const l = Math.max(Math.max(...p.map((q) => q.x)) - x, Math.max(...p.map((q) => q.y)) - y);
      return { x: x / w, y: y / w, l: l / w, dados: r.text };
    })
    .sort((q, o) => q.y - o.y || q.x - o.x);
}

/** Pedaço da página em torno do QR, sem invadir o QR do ingresso seguinte. */
function areaDoTrecho(q: Caixa, todas: Caixa[], alturaRel: number) {
  const w = Math.min(1, q.l * 4.6);
  const x = Math.min(Math.max(0, q.x + q.l / 2 - w / 2), 1 - w);
  const y = Math.max(0, q.y - q.l * 0.12);
  const proximo = Math.min(...todas.filter((o) => o.y > q.y + q.l).map((o) => o.y - q.l * 0.12), alturaRel);
  return { x, y, w, h: Math.min(proximo, q.y + q.l * 2.5) - y };
}

type Desenhar = (area: { x: number; y: number; w: number; h: number }, larguraPx: number) => Promise<HTMLCanvasElement>;

async function ingressosDaPagina(g: CanvasRenderingContext2D, w: number, h: number, vistos: Set<string>, desenhar: Desenhar): Promise<Ingresso[]> {
  const todas = await acharQrs(g, w, h);
  const out: Ingresso[] = [];
  for (const q of todas) {
    if (vistos.has(q.dados)) continue;
    vistos.add(q.dados);
    const m = q.l * 0.12; // margem branca que o leitor precisa
    const qr = await desenhar({ x: q.x - m, y: q.y - m, w: q.l + 2 * m, h: q.l + 2 * m }, 720);
    const trecho = await desenhar(areaDoTrecho(q, todas, h / w), 1000);
    out.push({ qr: await imagem(qr, 'image/png'), trecho: await imagem(trecho) });
  }
  return out;
}

async function abrirPdf(blob: Blob): Promise<Documento> {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.min.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const tarefa = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false });
  const pdf = await tarefa.promise;
  const doc: Documento = { paginas: [], ingressos: [] };
  const vistos = new Set<string>();
  const porLink: Ingresso[] = [];
  try {
    for (let n = 1; n <= pdf.numPages; n++) {
      const pag: PDFPageProxy = await pdf.getPage(n);
      const base = pag.getViewport({ scale: 1 });
      const vp = pag.getViewport({ scale: LARGURA / base.width });
      const { c, g } = tela(vp.width, vp.height);
      await pag.render({ canvasContext: g, viewport: vp }).promise;

      if (n <= MAX_PAGINAS_QR) {
        doc.ingressos.push(...(await ingressosDaPagina(g, c.width, c.height, vistos, async (a, larguraPx) => {
          const escala = larguraPx / (a.w * base.width);
          const t = tela(larguraPx, (larguraPx * a.h) / a.w);
          const v = pag.getViewport({ scale: escala, offsetX: -a.x * base.width * escala, offsetY: -a.y * base.width * escala });
          await pag.render({ canvasContext: t.g, viewport: v }).promise;
          return t.c;
        })));
      }

      const links: LinkPagina[] = [];
      for (const an of await pag.getAnnotations()) {
        if (an.subtype !== 'Link' || !/^https?:/i.test(an.url ?? '')) continue;
        const [x1, y1, x2, y2] = base.convertToViewportRectangle(an.rect);
        const x = Math.min(x1, x2);
        const y = Math.min(y1, y2);
        const w = Math.abs(x2 - x1);
        const h = Math.abs(y2 - y1);
        links.push({ href: an.url, x: (100 * x) / base.width, y: (100 * y) / base.height, w: (100 * w) / base.width, h: (100 * h) / base.height });
        if (LINK_INGRESSO.test(an.url) && !porLink.some((i) => i.link!.href === an.url)) {
          const texto = await pag.getTextContent();
          const rotulo = texto.items
            .filter((i) => {
              if (!('str' in i)) return false;
              const [tx, ty] = base.convertToViewportPoint(i.transform[4] + i.width / 2, i.transform[5] + i.height / 3);
              return tx >= x && tx <= x + w && ty >= y && ty <= y + h;
            })
            .map((i) => ('str' in i ? i.str : ''))
            .join('')
            .trim();
          porLink.push({ link: { href: an.url, rotulo } });
        }
      }
      doc.paginas.push({ largura: c.width, altura: c.height, url: await imagem(c), links });
      pag.cleanup();
    }
  } finally {
    void tarefa.destroy();
  }
  if (!doc.ingressos.length) doc.ingressos = porLink;
  return doc;
}

async function abrirImagem(blob: Blob): Promise<Documento> {
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.src = url;
  await img.decode();
  const pagina: Pagina = { url, largura: img.naturalWidth, altura: img.naturalHeight, links: [] };
  const escala = Math.min(1, LARGURA / img.naturalWidth);
  const { c, g } = tela(img.naturalWidth * escala, img.naturalHeight * escala);
  g.drawImage(img, 0, 0, c.width, c.height);
  const ingressos = await ingressosDaPagina(g, c.width, c.height, new Set(), async (a, larguraPx) => {
    const t = tela(larguraPx, (larguraPx * a.h) / a.w);
    const k = larguraPx / a.w; // largura que a imagem inteira teria nesta escala
    t.g.drawImage(img, -a.x * k, -a.y * k, k, (k * img.naturalHeight) / img.naturalWidth);
    return t.c;
  });
  c.width = c.height = 0;
  return { paginas: [pagina], ingressos };
}

// Reabrir o mesmo documento é imediato: fica na memória até fechar o app.
const prontos = new Map<string, Promise<Documento>>();

export function separarIngressos(chave: string, urlArquivo: string, mime: string): Promise<Documento> {
  let p = prontos.get(chave);
  if (!p) {
    p = fetch(urlArquivo).then((r) => r.blob()).then((b) => (mime.startsWith('image/') ? abrirImagem(b) : abrirPdf(b)));
    prontos.set(chave, p);
    p.catch(() => prontos.delete(chave));
  }
  return p;
}
