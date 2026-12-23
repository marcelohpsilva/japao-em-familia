// Item 10: ações "ao entrar" (coluna gatilho = entrada).
// No dia, depois das 07:00 (hora do dia) ou quando o primeiro item do dia for marcado,
// aparece um banner no topo com essas ações e um botão "Feito" para cada.
// Some quando todas estiverem feitas. Tudo local: funciona offline.
import { motion } from 'framer-motion';
import type { Cartao } from '../lib/game';
import { useUi } from '../lib/ui';
import { Icone } from './Icone';

export function BannerEntrada({ acoes, feitos, onFeito, extra }: {
  acoes: Cartao[];
  feitos: Record<string, number>;
  onFeito(c: Cartao, x: number, y: number): void;
  /** conteúdo opcional dentro do banner (ex.: assistente de Premier Access) */
  extra?: (c: Cartao) => React.ReactNode;
}) {
  const ui = useUi();
  const pendentes = acoes.filter((c) => !feitos[c.chave]);
  if (!pendentes.length) return null;
  return (
    <motion.section
      className="banner-entrada cartao-toy"
      aria-label="Ao entrar no parque"
      initial={{ y: -12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
    >
      <h2 className="banner-entrada-titulo">
        <Icone n="ingresso" t={24} /> Ao entrar no parque
        <span className="banner-entrada-conta">{acoes.length - pendentes.length} de {acoes.length}</span>
      </h2>
      <ul className="banner-entrada-lista">
        {pendentes.map((c) => (
          <li key={c.chave}>
            <div className="banner-entrada-acao">
              <button type="button" className="banner-entrada-texto" onClick={() => ui.abrirItem(c.principal)}>
                {c.critico && <Icone n="importante" t={18} rotulo="Importante" />}{' '}
                {c.principal.titulo}
              </button>
              <button
                type="button"
                className="btn btn-feito"
                onClick={(ev) => onFeito(c, ev.clientX, ev.clientY)}
                aria-label={`Feito: ${c.principal.titulo}`}
              >
                <Icone n="feito" t={18} /> Feito
              </button>
            </div>
            {extra?.(c)}
          </li>
        ))}
      </ul>
    </motion.section>
  );
}
