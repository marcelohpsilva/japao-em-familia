import { useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import type { ArquivoDrive } from '../lib/comprovantes';
import { separarIngressos, type Documento, type Ingresso } from '../lib/ingressos';
import { vibrar } from '../lib/fx';
import { Icone } from './Icone';
import { Musubi } from './Musubi';
import { Folha } from './Overlays';

type Aberto =
  | { ok: true; url: string; mime: string; nome: string; doc: Documento | null } // doc nulo: não deu para separar, mostra o arquivo cru
  | { ok: false; motivo: string };

interface Cartao { arq: ArquivoDrive; sub: number; ingresso?: Ingresso; aberto?: Aberto }

const chaveDe = (a: ArquivoDrive) => `${a.id}|${a.modifiedTime ?? ''}`;

/**
 * Abre os documentos de um item, um ingresso por vez. A coluna "comprovante" pode ter vários nomes
 * separados por ";", cada nome pode ter vários arquivos, e cada arquivo pode ter vários ingressos.
 */
export function Comprovante({ nomes, onFechar }: { nomes: string | null; onFechar(): void }) {
  const { resolver, abrirArquivo, procurarDeNovo, fonte, online, arvore } = useStore();
  const refs = (nomes ?? '').split(';').map((x) => x.trim()).filter(Boolean);
  const resolucoes = refs.map((r) => ({ ref: r, ...resolver(r) }));
  const arquivos = [...new Map(resolucoes.flatMap((r) => r.arquivos).map((a) => [a.id, a])).values()];
  const naoAchados = resolucoes.filter((r) => !r.arquivos.length).map((r) => r.ref);
  const [abertos, setAbertos] = useState<Record<string, Aberto>>({});
  // Guarda arquivo + posição dentro dele: a contagem pode crescer enquanto os outros abrem.
  const [pos, setPos] = useState<{ id: string; sub: number } | null>(null);
  const [procurou, setProcurou] = useState(false);
  const toque = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setPos(null);
    setProcurou(false);
  }, [nomes]);

  // Não achou nada? Relê as pastas uma vez (pode ter sido enviado depois da última atualização).
  useEffect(() => {
    if (nomes && fonte === 'google' && online && !procurou && naoAchados.length) {
      setProcurou(true);
      void procurarDeNovo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nomes, naoAchados.length, procurou]);

  // Abre um arquivo de cada vez, na ordem: o primeiro ingresso aparece sem esperar os outros.
  const lista = arquivos.map(chaveDe).join(';');
  useEffect(() => {
    if (!nomes) return;
    let vivo = true;
    const urls: string[] = [];
    setAbertos({});
    void (async () => {
      for (const arq of arquivos) {
        const r = await abrirArquivo(arq);
        if (r.ok) urls.push(r.url);
        if (!vivo) break;
        let aberto: Aberto = r.ok ? { ...r, doc: null } : r;
        if (r.ok) {
          try {
            aberto = { ...r, doc: await separarIngressos(chaveDe(arq), r.url, r.mime) };
          } catch (e) {
            console.warn('Não deu para separar os ingressos', e);
          }
        }
        if (!vivo) break;
        setAbertos((x) => ({ ...x, [arq.id]: aberto }));
      }
      if (!vivo) urls.forEach((u) => URL.revokeObjectURL(u));
    })();
    return () => {
      vivo = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nomes, lista]);

  const cartoes: Cartao[] = arquivos.flatMap((arq): Cartao[] => {
    const aberto = abertos[arq.id];
    const ing = aberto?.ok ? aberto.doc?.ingressos ?? [] : [];
    return ing.length ? ing.map((ingresso, sub) => ({ arq, sub, ingresso, aberto })) : [{ arq, sub: 0, aberto }];
  });
  const achado = pos ? cartoes.findIndex((c) => c.arq.id === pos.id && c.sub === pos.sub) : 0;
  const i = Math.max(0, achado);
  const atual = cartoes[i];
  const total = cartoes.length;
  const abrindoOutros = arquivos.some((a) => !abertos[a.id]);
  const nomeDoCartao = atual?.ingresso ? 'Ingresso' : 'Documento';

  const irPara = (k: number) => {
    const c = cartoes[k];
    if (!c || k === i) return;
    vibrar(15);
    setPos({ id: c.arq.id, sub: c.sub });
  };

  const paginas = atual?.aberto?.ok ? atual.aberto.doc?.paginas ?? [] : [];

  return (
    <Folha aberta={!!nomes} onFechar={onFechar} titulo="Comprovante">
      <div
        className="comprovante"
        onTouchStart={(e) => {
          // Com zoom, o dedo serve para andar pela imagem, não para trocar de ingresso.
          const semZoom = (window.visualViewport?.scale ?? 1) < 1.05;
          toque.current = e.touches.length === 1 && semZoom ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
        }}
        onTouchEnd={(e) => {
          const t = toque.current;
          toque.current = null;
          if (!t) return;
          const dx = e.changedTouches[0].clientX - t.x;
          const dy = e.changedTouches[0].clientY - t.y;
          if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) irPara(i + (dx < 0 ? 1 : -1));
        }}
      >
        <h2>{total > 1 ? 'Comprovantes' : 'Comprovante'}</h2>
        {total > 1 && (
          <nav className="passa-ingresso" aria-label="Ingressos">
            <button type="button" onClick={() => irPara(i - 1)} disabled={i === 0} aria-label="Anterior"><Icone n="esquerda" t={26} /></button>
            <div>
              <p aria-live="polite">{nomeDoCartao} {i + 1} de {total}</p>
              <span className="passa-bolas" aria-hidden="true">
                {cartoes.map((c, k) => <i key={`${c.arq.id}-${c.sub}`} className={k === i ? 'on' : ''} />)}
              </span>
              {abrindoOutros && <small>Abrindo os outros…</small>}
            </div>
            <button type="button" onClick={() => irPara(i + 1)} disabled={i === total - 1} aria-label="Próximo"><Icone n="direita" t={26} /></button>
          </nav>
        )}
        {fonte === 'demo' && (
          <div className="aviso-box">
            <Musubi pose="idle" size={64} />
            <p>No modo exemplo não há documentos. Entre com o Google para ver os reais.</p>
          </div>
        )}
        {fonte !== 'demo' && !arquivos.length && (
          <div className="aviso-box">
            <Musubi pose="idle" size={64} />
            <p>
              Documento não achado na pasta Viagem-Japao
              {arvore.length === 0 ? ' (em Ajustes, toque em Atualizar agora para ler as pastas)' : ''}.
            </p>
            <p className="comprovante-nome">Procurado: {naoAchados.join('; ')}</p>
          </div>
        )}
        {atual && !atual.aberto && <p className="carregando">Abrindo…</p>}
        {atual?.aberto && !atual.aberto.ok && (
          <div className="aviso-box">
            <Musubi pose="idle" size={64} />
            <p>{atual.aberto.motivo}</p>
          </div>
        )}
        {atual?.ingresso?.qr && (
          <div className="ingresso-qr">
            <img src={atual.ingresso.qr} alt={`QR code do ingresso ${i + 1}`} className="ingresso-codigo" />
            <img src={atual.ingresso.trecho} alt={`Dados do ingresso ${i + 1}`} className="ingresso-trecho" />
          </div>
        )}
        {atual?.ingresso?.link && (
          <div className="ingresso-qr ingresso-online">
            <p><b>{atual.ingresso.link.rotulo || `Ingresso ${i + 1}`}</b></p>
            <p>O QR code deste ingresso só abre no site, com internet.</p>
            <a className="btn btn-primario" href={atual.ingresso.link.href} target="_blank" rel="noreferrer"><Icone n="ingresso" /> Abrir este ingresso</a>
          </div>
        )}
        {atual?.aberto?.ok && (
          <>
            {atual.ingresso && <h3 className="comprovante-inteiro">Documento inteiro</h3>}
            {atual.aberto.doc ? (
              paginas.map((p, k) => (
                <div key={p.url} className="comprovante-pagina" style={{ aspectRatio: `${p.largura} / ${p.altura}` }}>
                  <img src={p.url} alt={`Página ${k + 1} de ${paginas.length}`} />
                  {p.links.map((l, n) => (
                    <a key={n} href={l.href} target="_blank" rel="noreferrer" aria-label="Link do documento" style={{ left: `${l.x}%`, top: `${l.y}%`, width: `${l.w}%`, height: `${l.h}%` }} />
                  ))}
                </div>
              ))
            ) : (
              <object data={atual.aberto.url} type={atual.aberto.mime} className="comprovante-pdf" aria-label={`Comprovante ${atual.aberto.nome}`}>
                <p>Não deu para mostrar aqui.</p>
              </object>
            )}
            <a className="btn" href={atual.aberto.url} target="_blank" rel="noreferrer" download={atual.aberto.nome}>
              Abrir o arquivo original
            </a>
          </>
        )}
        {atual && (
          <p className="comprovante-nome">{[...atual.arq.caminho, atual.arq.nome].join(' › ')}</p>
        )}
        {arquivos.length > 0 && naoAchados.length > 0 && (
          <p className="legenda">Não achado: {naoAchados.join('; ')}</p>
        )}
      </div>
    </Folha>
  );
}
