// O Musubi no palco: pisca, segue o dedo com os olhos, pula quando tocado e fala.
// O balão alterna o que importa no dia com frases úteis em japonês, que o celular pode ler em voz alta.
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Icone } from './Icone';
import { Musubi, type Expressao, type Roupa } from './Art';

export interface Fala { texto: string; jp?: string; romaji?: string }

const FRASES: Record<Roupa, Fala[]> = {
  padrao: [
    { jp: 'ありがとうございます', romaji: 'Arigatō gozaimasu', texto: 'Muito obrigado' },
    { jp: 'これをください', romaji: 'Kore o kudasai', texto: 'Quero este, por favor' },
    { jp: 'トイレはどこですか', romaji: 'Toire wa doko desu ka?', texto: 'Onde é o banheiro?' },
  ],
  parque: [
    { jp: '三人です', romaji: 'San-nin desu', texto: 'Somos três' },
    { jp: '写真を撮ってもらえますか', romaji: 'Shashin o totte moraemasu ka?', texto: 'Pode tirar uma foto da gente?' },
    { jp: '楽しい！', romaji: 'Tanoshii!', texto: 'Que divertido!' },
  ],
  inverno: [
    { jp: '寒いですね', romaji: 'Samui desu ne', texto: 'Que frio, né?' },
    { jp: '富士山はどこですか', romaji: 'Fujisan wa doko desu ka?', texto: 'Onde está o Monte Fuji?' },
  ],
  trem: [
    { jp: 'すみません', romaji: 'Sumimasen', texto: 'Com licença, desculpe' },
    { jp: '何番線ですか', romaji: 'Nan-ban-sen desu ka?', texto: 'Qual é a plataforma?' },
  ],
  fome: [
    { jp: 'いただきます', romaji: 'Itadakimasu', texto: 'Diz-se antes de comer' },
    { jp: '辛くないですか', romaji: 'Karakunai desu ka?', texto: 'Não é apimentado?' },
    { jp: 'お会計お願いします', romaji: 'Okaikei onegai shimasu', texto: 'A conta, por favor' },
  ],
  dormindo: [{ jp: 'おやすみなさい', romaji: 'Oyasuminasai', texto: 'Boa noite' }],
  viagem: [
    { jp: '行ってきます', romaji: 'Ittekimasu', texto: 'Estou indo! (ao sair de casa)' },
    { jp: '楽しみです', romaji: 'Tanoshimi desu', texto: 'Mal posso esperar' },
  ],
};

function vozJaponesa(): SpeechSynthesisVoice | undefined {
  return window.speechSynthesis?.getVoices().find((v) => v.lang.startsWith('ja'));
}

/** Olhos do Musubi acompanham o último toque em qualquer lugar da tela. */
function useOlhar(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    let raf = 0;
    const h = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 120);
        el.style.setProperty('--olho-x', `${((dx / d) * 3.4 * k).toFixed(2)}px`);
        el.style.setProperty('--olho-y', `${((dy / d) * 3 * k).toFixed(2)}px`);
      });
    };
    window.addEventListener('pointermove', h, { passive: true });
    window.addEventListener('pointerdown', h, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', h);
      window.removeEventListener('pointerdown', h);
    };
  }, [ref]);
}

export function MusubiVivo({ roupa, expressao = 'neutra', falas, abertura, tamanho = 92 }: {
  roupa: Roupa;
  expressao?: Expressao;
  /** o que ele tem a dizer sobre o dia, antes das frases em japonês */
  falas: Fala[];
  /** fala que aparece sozinha (muda → aparece de novo) */
  abertura?: Fala | null;
  tamanho?: number;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useOlhar(ref);
  const pulo = useAnimationControls();
  const [fala, setFala] = useState<Fala | null>(null);
  const [rindo, setRindo] = useState(false);
  const n = useRef(0);
  const some = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mostrar = (f: Fala | null, ms = 7000) => {
    clearTimeout(some.current);
    setFala(f);
    if (f) some.current = setTimeout(() => setFala(null), ms);
  };
  useEffect(() => () => clearTimeout(some.current), []);
  const chave = abertura ? abertura.texto + (abertura.jp ?? '') : '';
  useEffect(() => {
    if (abertura) mostrar(abertura, 8000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
  useEffect(() => {
    if (expressao !== 'neutra') void pulo.start({ y: [0, -26, 0, -12, 0], transition: { duration: 0.7 } });
  }, [expressao, pulo]);

  const tocar = () => {
    const frases = FRASES[roupa];
    const i = n.current++;
    // uma sobre o dia, uma em japonês, e assim por diante
    mostrar(falas.length && i % 2 === 0 ? falas[(i / 2) % falas.length] : frases[Math.floor(i / 2) % frases.length]);
    setRindo(true);
    setTimeout(() => setRindo(false), 900);
    void pulo.start({ y: [0, -30, 0, -10, 0], scaleY: [1, 1.08, 0.86, 1.03, 1], scaleX: [1, 0.95, 1.1, 0.98, 1], transition: { duration: 0.62, times: [0, 0.35, 0.62, 0.82, 1] } });
  };
  const voz = fala?.jp ? vozJaponesa() : undefined;

  return (
    <div className="musubi-palco">
      <motion.button ref={ref} type="button" className="musubi-botao" animate={pulo} onClick={tocar} aria-label="Musubi: toque para uma dica ou uma frase em japonês">
        <Musubi roupa={roupa} expressao={rindo && expressao === 'neutra' ? 'feliz' : expressao} size={tamanho} vivo />
      </motion.button>
      <AnimatePresence mode="wait">
        {fala && (
          <motion.div
            key={fala.texto + (fala.jp ?? '')}
            className="balao"
            role="status"
            initial={{ opacity: 0, scale: 0.7, x: -14 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.08 } }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          >
            <button type="button" className="balao-texto" onClick={() => mostrar(null)}>
              {fala.jp && <span lang="ja" className="balao-jp">{fala.jp}</span>}
              {fala.romaji && <span lang="ja-Latn" className="balao-romaji">{fala.romaji}</span>}
              <span>{fala.texto}</span>
            </button>
            {voz && (
              <button
                type="button"
                className="balao-voz"
                aria-label="Ouvir em japonês"
                onClick={() => {
                  const u = new SpeechSynthesisUtterance(fala.jp);
                  u.voice = voz;
                  u.lang = 'ja-JP';
                  u.rate = 0.85;
                  speechSynthesis.cancel();
                  speechSynthesis.speak(u);
                }}
              >
                <Icone n="som" t={20} />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
