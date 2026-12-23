// Checklist "Pronto para offline" (item 8 do escopo): o que cada celular precisa ter antes do embarque.
// O que dá para saber sozinho (instalado, login, documentos) é detectado; o resto é marcado à mão,
// só neste aparelho (kv:prontoOffline).
import { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import { kvGet, kvSet } from '../lib/db';
import { useDocsNoAparelho } from '../lib/docs';
import { Icone } from './Icone';

interface Passo {
  id: string;
  titulo: string;
  como: string;
}

/** Ordem pensada para fazer de uma vez, com Wi-Fi, alguns dias antes de viajar. */
const PASSOS: Passo[] = [
  {
    id: 'instalar',
    titulo: 'App instalado na tela inicial',
    como: 'iPhone: abrir no Safari → Compartilhar → Adicionar à Tela de Início. Android: Chrome → menu → Instalar app. Depois, abrir sempre pelo ícone.',
  },
  {
    id: 'login',
    titulo: 'Entrar com a sua conta Google',
    como: 'Pelo ícone do app, tocar em "Entrar com Google" e confirmar que o roteiro aparece.',
  },
  {
    id: 'documentos',
    titulo: 'Documentos baixados para offline',
    como: 'Com Wi-Fi, tocar em "Baixar tudo para offline" e esperar terminar.',
  },
  {
    id: 'mapas',
    titulo: 'Mapas offline: Osaka, Kawaguchiko e Tóquio',
    como: 'Google Maps → foto do perfil → Mapas off-line → Selecionar seu mapa. Baixar as três regiões.',
  },
  {
    id: 'tradutor',
    titulo: 'Japonês offline no Google Tradutor',
    como: 'Google Tradutor → escolher Japonês → tocar no ícone de download ao lado do idioma.',
  },
  {
    id: 'agenda',
    titulo: 'Alarmes do Google Agenda neste celular',
    como: 'Abrir o Google Agenda e conferir que os eventos da viagem aparecem, no horário do Japão, com notificação ligada.',
  },
  {
    id: 'usj',
    titulo: 'App da USJ com ingressos e Express',
    como: 'Ingressos e Express registrados no app oficial da Universal Studios Japan.',
  },
  {
    id: 'disney',
    titulo: 'App do Tokyo Disney Resort com os ingressos no grupo',
    como: 'Ingressos dos dois dias ligados ao mesmo grupo no app oficial (é por ele que se compra o Premier Access).',
  },
  {
    id: 'klook',
    titulo: 'Voucher do Fuji-Q no Klook',
    como: 'Abrir o app do Klook e confirmar que o voucher aparece (de preferência com o QR salvo).',
  },
];

function estaInstalado(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia?.('(display-mode: standalone)').matches || nav.standalone === true;
}

export function ProntoOffline() {
  const s = useStore();
  const { arquivos, jaBaixados } = useDocsNoAparelho();
  const [marcados, setMarcados] = useState<Record<string, boolean>>({});
  const [baixando, setBaixando] = useState<string | null>(null);

  useEffect(() => {
    void kvGet<Record<string, boolean>>('prontoOffline').then((m) => m && setMarcados(m));
  }, []);

  // Detectados: não dá para desmarcar à mão.
  const auto: Record<string, boolean | undefined> = {
    instalar: estaInstalado() || undefined,
    login: (s.fonte === 'google' && !!s.usuario) || undefined,
    documentos: (s.fonte === 'google' && arquivos.length > 0 && jaBaixados === arquivos.length) || undefined,
  };
  const feito = (id: string) => !!(auto[id] || marcados[id]);
  const n = PASSOS.filter((p) => feito(p.id)).length;
  const pronto = n === PASSOS.length;

  const alternar = (id: string) => {
    const novo = { ...marcados, [id]: !marcados[id] };
    setMarcados(novo);
    void kvSet('prontoOffline', novo);
  };

  return (
    <section className="cartao-toy bloco pronto-offline" aria-labelledby="pronto-offline-titulo">
      <h2 className="secao-titulo" id="pronto-offline-titulo">
        Pronto para offline <span className="pronto-contagem">{n} de {PASSOS.length}</span>
      </h2>
      {pronto ? (
        <p className="selo selo-pronto"><Icone n="feito" t={16} /> Pronto para viajar</p>
      ) : (
        <p className="legenda" style={{ textAlign: 'left', margin: '0 0 8px' }}>
          Cada pessoa faz no próprio celular, com Wi-Fi, antes do embarque. Fica guardado só neste aparelho.
        </p>
      )}
      <div className="barra-progresso" role="progressbar" aria-valuemin={0} aria-valuemax={PASSOS.length} aria-valuenow={n} aria-label="Passos concluídos">
        <span style={{ width: `${(n / PASSOS.length) * 100}%` }} />
      </div>
      <ul className="lista-pronto">
        {PASSOS.map((p) => {
          const detectado = !!auto[p.id];
          return (
            <li key={p.id} className={feito(p.id) ? 'ok' : ''}>
              <label className="chave">
                <input
                  type="checkbox"
                  checked={feito(p.id)}
                  disabled={detectado}
                  onChange={() => alternar(p.id)}
                />
                <span>
                  <b>{p.titulo}</b>
                  {detectado && <small className="pronto-auto"> · detectado</small>}
                  <br />
                  <small>{p.como}</small>
                </span>
              </label>
              {p.id === 'documentos' && s.fonte === 'google' && !detectado && (
                <div className="pronto-acao">
                  <small>Documentos no aparelho: {jaBaixados} de {arquivos.length}</small>
                  <button
                    type="button"
                    className="btn"
                    disabled={!s.online || !!baixando}
                    onClick={async () => {
                      try {
                        await s.baixarTudo((k, t) => setBaixando(`${k} de ${t}`));
                      } catch (e) {
                        alert(e instanceof Error ? e.message : 'Erro ao baixar');
                      }
                      setBaixando(null);
                    }}
                  >
                    {baixando ? `Baixando ${baixando}…` : <><Icone n="baixar" /> Baixar tudo para offline</>}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
