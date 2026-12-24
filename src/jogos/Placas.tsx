// Placas do Japão: o painel pede em português, o Musubi corre até a placa certa antes de o trem sair.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icone } from '../components/Icone';
import { Musubi } from '../components/Musubi';
import { vibrar } from '../lib/fx';
import { aprender, numero, oQueSabe } from '../lib/jogos';
import { som } from '../lib/som';
import { useLaco, type JogoProps } from './comum';
import { montar, NOME_TEMA, PLACAS, type Placa, type Tema } from './placas';
import { sorteio } from './sorteio';

const TEMPO = (n: number) => Math.max(5.5, 10 - n * 0.5); // segundos para responder
const ESPERA_CERTA = 1500;
const ESPERA_ERRADA = 2900; // tempo de ler a resposta certa

export function PlacaJp({ p, aberta = false }: { p: Placa; aberta?: boolean }) {
  return (
    <span className={`placa-jp placa-${p.papel}`}>
      <span lang="ja" className={`placa-kanji placa-n${Math.min(4, p.jp.length)}`}>{p.jp}</span>
      {aberta && <span className="placa-leitura"><i lang="ja-Latn">{p.romaji}</i> {p.pt}</span>}
    </span>
  );
}

/** Todas as placas, para consultar na rua sem internet. */
export function ListaPlacas() {
  return (
    <div className="placas-lista">
      {(Object.keys(NOME_TEMA) as Tema[]).map((t) => (
        <section key={t}>
          <h3>{NOME_TEMA[t]}</h3>
          <ul>
            {PLACAS.filter((p) => p.tema === t).map((p) => (
              <li key={p.jp}>
                <PlacaJp p={p} />
                <span><b>{p.pt}</b><small lang="ja-Latn">{p.romaji}</small></span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function Placas({ pausado, onFim }: JogoProps) {
  const perguntas = useMemo(() => montar(sorteio((Math.random() * 2 ** 31) | 0), oQueSabe()), []);
  const [n, setN] = useState(0);
  const [toque, setToque] = useState<{ jp: string; certo: boolean; pontos: number } | null>(null);
  const [pontos, setPontos] = useState(0);
  const [seguidas, setSeguidas] = useState(0);
  const erros = useRef<Placa[]>([]);
  const resta = useRef(TEMPO(0));
  const espera = useRef(0);
  const barra = useRef<HTMLSpanElement>(null);
  const acertos = useRef(0);
  const { certa, opcoes } = perguntas[n];

  const responder = (jp: string | null) => {
    if (toque) return;
    const certo = jp === certa.jp;
    aprender(certa.jp, certo);
    let ganho = 0;
    if (certo) {
      acertos.current++;
      ganho = 100 + Math.round((50 * Math.max(0, resta.current)) / TEMPO(n));
      setSeguidas((s) => s + 1);
      som((b) => b.certo(seguidas + 1));
      vibrar(14);
    } else {
      setSeguidas(0);
      erros.current.push(certa);
      som((b) => b.errado());
      vibrar(90);
    }
    setPontos((p) => p + ganho);
    setToque({ jp: jp ?? '', certo, pontos: ganho });
    espera.current = certo ? ESPERA_CERTA : ESPERA_ERRADA;
  };
  const seguir = () => {
    if (!toque) return;
    if (n + 1 >= perguntas.length) {
      const faltou = erros.current;
      espera.current = Infinity;
      onFim(pontos, (
        <>
          {acertos.current} de {perguntas.length} placas certas.
          {faltou.length > 0 && (
            <span className="placas-rever">
              {faltou.map((p) => <span key={p.jp}><b lang="ja">{p.jp}</b> {p.pt}</span>)}
            </span>
          )}
        </>
      ));
      return;
    }
    resta.current = TEMPO(n + 1);
    setToque(null);
    setN(n + 1);
  };

  useLaco((dt) => {
    if (toque) {
      espera.current -= dt * 1000;
      if (espera.current <= 0) seguir();
      return;
    }
    const antes = Math.ceil(resta.current);
    resta.current -= dt;
    if (antes !== Math.ceil(resta.current) && antes <= 4 && antes > 1) som((b) => b.tique(antes === 2));
    if (barra.current) barra.current.style.transform = `scaleX(${Math.max(0, resta.current / TEMPO(n)).toFixed(3)})`;
    if (resta.current <= 0) responder(null);
  }, pausado);

  // o Musubi corre até a placa tocada
  const [passo, setPasso] = useState(0);
  const grade = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!toque?.jp) {
      setPasso(0);
      return;
    }
    const el = grade.current?.querySelector<HTMLElement>(`[data-jp="${toque.jp}"]`);
    const r = el?.getBoundingClientRect();
    const g = grade.current?.getBoundingClientRect();
    if (r && g) setPasso(r.left + r.width / 2 - (g.left + g.width / 2));
  }, [toque]);

  return (
    <div className="placas" data-trem={toque ? 'sai' : 'para'}>
      <div className="jogo-placar">
        <b><span>{numero(pontos)}</span></b>
        <span className="jogo-tempo">{n + 1} de {perguntas.length}</span>
      </div>
      <div className="placas-painel" role="status">
        <span className="placas-pergunta" key={n}>{certa.pergunta}</span>
        <span className="placas-barra"><span ref={barra} /></span>
      </div>
      <div className="placas-grade" ref={grade} data-n={opcoes.length}>
        {opcoes.map((p) => {
          const estado = !toque ? '' : p.jp === certa.jp ? 'certa' : p.jp === toque.jp ? 'errada' : 'fora';
          return (
            <button key={`${n}${p.jp}`} type="button" data-jp={p.jp} className={estado} onClick={() => responder(p.jp)} disabled={!!toque}>
              <PlacaJp p={p} aberta={estado === 'certa' || estado === 'errada'} />
              {estado === 'certa' && <Icone n="feito" t={22} className="placas-sinal" rotulo="certa" />}
              {estado === 'errada' && <Icone n="fechar" t={18} className="placas-sinal placas-sinal-x" rotulo="errada" />}
            </button>
          );
        })}
      </div>
      <div className="placas-plataforma" aria-hidden="true">
        <svg className="placas-trem" viewBox="0 0 620 170" preserveAspectRatio="xMinYMax meet">
          <path d="M20 26 Q20 14 34 14 H606 Q620 14 620 26 V150 H20 Z" fill="#F4F6FB" />
          <path d="M20 96 H620 V112 H20 Z" fill="#3FA968" />
          <path d="M20 118 H620 V123 H20 Z" fill="#FFC42E" />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${44 + i * 196} 0)`}>
              <rect x="0" y="34" width="84" height="50" rx="8" fill="#2B3F78" />
              <path d="M8 40 h26 l-18 38 h-8z" fill="#fff" opacity=".14" />
              <rect x="104" y="28" width="66" height="122" rx="6" fill="#DCE2F0" stroke="#A9B3D0" strokeWidth="2.5" />
              <path d="M137 28 V150" stroke="#A9B3D0" strokeWidth="2.5" />
              <rect x="110" y="38" width="22" height="44" rx="5" fill="#2B3F78" />
              <rect x="142" y="38" width="22" height="44" rx="5" fill="#2B3F78" />
            </g>
          ))}
          <path d="M20 150 H620 V160 H20 Z" fill="#8A93B4" />
        </svg>
        <div className="placas-piso" />
        <div className="placas-cao" style={{ transform: `translateX(${passo}px)` }}>
          <Musubi key={toque ? (toque.certo ? 'sim' : 'nao') : 'pensa'} roupa="trem" livre={!!toque} expressao={toque ? (toque.certo ? 'feliz' : 'alerta') : 'neutra'} size={116} />
          {toque && <span className={`placas-ganho ${toque.certo ? '' : 'placas-perdeu'}`}>{toque.certo ? `+${toque.pontos}` : toque.jp ? 'Quase!' : 'O trem saiu!'}</span>}
        </div>
        {seguidas > 1 && !toque && <span className="placas-seguidas">{seguidas} seguidas</span>}
      </div>
      {toque && <button type="button" className={`placas-seguir ${passo > 0 ? 'placas-seguir-esq' : ''}`} onClick={() => (espera.current = 0)}>Próxima <Icone n="direita" t={18} /></button>}
    </div>
  );
}
