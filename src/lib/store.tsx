// Estado do app: de onde vêm os dados, cópia local, moedas e ajustes.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Fonte, Roteiro, StatusItem } from '../types';
import { apagarTudo, arquivoGet, arquivoSet, arquivosSalvos, kvGet, kvSet } from './db';
import {
  acharIds,
  baixarArquivo,
  entrar,
  lerRoteiro,
  lerUsuario,
  listarArvore,
  sair,
  SemAcessoError,
  TokenExpiradoError,
  carregarToken,
  carregarPreferenciaEscrita,
  gravarStatusItem,
  gravarStatusAcao,
  lerFinancas,
  podeEditarPlanilha,
  SemPermissaoEscritaError,
  tokenPodeEscrever,
  esquecerToken,
  prepararLogin,
  tokenAgora,
  tokenExpiraEm,
  type ArquivoDrive,
  type Usuario,
} from './google';
import exemploBruto from '../data/sample-roteiro.json';
import { referenciasDoRoteiro, resolverComprovante, type Resolucao } from './comprovantes';
import type { Financas } from './financas';
import { agora } from './time';
import { copiaEmDia } from './docs-versao';
import { enviarFila, type Gasto } from './gastos';
import { limparRoteiro } from './parse';
import { usarSom } from './som';

const exemplo = limparRoteiro(exemploBruto as Roteiro);

export type Sync = 'ocioso' | 'carregando' | 'precisa_login' | 'sem_acesso' | 'erro';

export type PreferenciaTema = 'claro' | 'neon' | 'auto';

export interface Ajustes {
  som: boolean;
  /** a pessoa já mexeu no botão de som? (antes de 24/12 ele vinha desligado) */
  somEscolhido?: boolean;
  animReduzidas: boolean;
  /** V3: 'auto' = néon das 17:30 às 05:00, hora do Japão */
  tema: PreferenciaTema;
  /** cenário acompanha a inclinação do celular */
  inclinar: boolean;
}

interface Estado {
  pronto: boolean;
  fonte: Fonte | null;
  roteiro: Roteiro | null;
  atualizadoEm: number | null;
  usuario: Usuario | null;
  sync: Sync;
  erro?: string;
  /** todos os documentos dentro de Viagem-Japao (qualquer subpasta) */
  arvore: ArquivoDrive[];
  /** arquivos guardados no aparelho: id → versão (modifiedTime) */
  baixados: Record<string, string>;
  /** a conta logada pode editar a planilha (só então aparece "Concluir pendência") */
  podeEditar: boolean;
  /** só existe para quem consegue abrir a Financas 2.0 */
  financas: Financas | null;
  /** datas (AAAA-MM-DD) em que o app foi aberto: para as conquistas */
  aberturas: string[];
  /** conquistas já ganhas: id → quando */
  conquistas: Record<string, number>;
  feitos: Record<string, number>;
  /** gastos ainda não gravados na Financas 2.0 */
  gastos: Gasto[];
  ajustes: Ajustes;
  online: boolean;
}

export type ResultadoComprovante =
  | { ok: true; url: string; mime: string; nome: string }
  | { ok: false; motivo: string };

interface Api extends Estado {
  usarExemplo(): Promise<void>;
  entrarGoogle(): Promise<void>;
  atualizar(interativo?: boolean): Promise<void>;
  marcar(chave: string, feito: boolean): void;
  resolver(ref: string): Resolucao;
  procurarDeNovo(): Promise<void>;
  abrirArquivo(arq: ArquivoDrive): Promise<ResultadoComprovante>;
  concluirPendencia(itemId: string, novoStatus: StatusItem): Promise<{ ok: true } | { ok: false; motivo: string }>;
  concluirAcao(numero: string): Promise<{ ok: true } | { ok: false; motivo: string }>;
  registrarAbertura(datas: string[]): void;
  ganharConquistas(ids: string[]): void;
  baixarTudo(progresso: (feitos: number, total: number) => void): Promise<void>;
  lancarGasto(g: Gasto): Promise<void>;
  descartarGasto(uid: string): Promise<void>;
  enviarGastos(pedirPermissao: boolean, antes?: Promise<void>): Promise<{ ok: true } | { ok: false; motivo: string }>;
  sairEApagar(): Promise<void>;
  setAjuste<K extends keyof Ajustes>(k: K, v: Ajustes[K]): void;
}

const Ctx = createContext<Api | null>(null);

const AJUSTES_PADRAO: Ajustes = { som: true, animReduzidas: false, tema: 'auto', inclinar: false };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [e, setE] = useState<Estado>({
    pronto: false,
    fonte: null,
    roteiro: null,
    atualizadoEm: null,
    usuario: null,
    sync: 'ocioso',
    arvore: [],
    baixados: {},
    podeEditar: false,
    financas: null,
    aberturas: [],
    conquistas: {},
    feitos: {},
    gastos: [],
    ajustes: AJUSTES_PADRAO,
    online: navigator.onLine,
  });
  const estado = useRef(e);
  estado.current = e;
  const patch = useCallback((p: Partial<Estado>) => setE((s) => ({ ...s, ...p })), []);

  // Carrega a cópia local logo ao abrir (funciona sem internet).
  useEffect(() => {
    (async () => {
      const [fonte, roteiro, atualizadoEm, usuario, arvore, feitos, ajustes, baixados] = await Promise.all([
        kvGet<Fonte>('fonte'),
        kvGet<Roteiro>('roteiro'),
        kvGet<number>('atualizadoEm'),
        kvGet<Usuario>('usuario'),
        kvGet<ArquivoDrive[]>('arvore'),
        kvGet<Record<string, number>>('feitos'),
        kvGet<Ajustes>('ajustes'),
        arquivosSalvos(),
        carregarToken(),
        carregarPreferenciaEscrita(),
      ]);
      const podeEditar = !!(await kvGet<boolean>('podeEditar'));
      const gastos = await kvGet<Gasto[]>('filaGastos');
      const [financas, aberturas, conquistas] = await Promise.all([
        kvGet<Financas>('financas'),
        kvGet<string[]>('aberturas'),
        kvGet<Record<string, number>>('conquistas'),
      ]);
      const demoNaUrl = new URLSearchParams(location.search).has('demo');
      // o som vinha desligado de fábrica: só vale o "não" de quem escolheu
      const som = ajustes?.somEscolhido ? ajustes.som : AJUSTES_PADRAO.som;
      usarSom(som);
      setE((s) => ({
        ...s,
        pronto: true,
        fonte: demoNaUrl ? 'demo' : (fonte ?? null),
        roteiro: demoNaUrl || fonte === 'demo' ? exemplo : roteiro ? limparRoteiro(roteiro) : null,
        atualizadoEm: atualizadoEm ?? null,
        usuario: usuario ?? null,
        arvore: Array.isArray(arvore) ? arvore : [],
        feitos: feitos ?? {},
        ajustes: { ...AJUSTES_PADRAO, ...ajustes, som },
        baixados,
        gastos: gastos ?? [],
        podeEditar,
        financas: fonte === 'google' && !demoNaUrl ? (financas ?? null) : null,
        aberturas: aberturas ?? [],
        conquistas: conquistas ?? {},
      }));
    })();
    const on = () => patch({ online: true });
    const off = () => patch({ online: false });
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, [patch]);

  // Comprovantes citados na planilha: baixa os que faltam ou mudaram no Drive. Um lote por vez.
  const loteDocs = useRef<Promise<void> | null>(null);
  const baixarPendentes = useCallback((token: string, progresso?: (feitos: number, total: number) => void) => {
    const rodar = async () => {
      const s = estado.current;
      const usados = new Map<string, ArquivoDrive>();
      for (const ref of referenciasDoRoteiro(s.roteiro?.itens ?? [])) {
        for (const a of resolverComprovante(ref, s.arvore).arquivos) usados.set(a.id, a);
      }
      const salvos = await arquivosSalvos();
      const faltam = [...usados.values()].filter((a) => !copiaEmDia(salvos, a));
      let n = 0;
      let falhas = 0;
      progresso?.(0, faltam.length);
      for (const arq of faltam) {
        try {
          const blob = await baixarArquivo(token, arq.id);
          await arquivoSet(arq.id, blob, arq.mimeType, arq.modifiedTime);
          setE((x) => ({ ...x, baixados: { ...x.baixados, [arq.id]: arq.modifiedTime ?? '' } }));
        } catch (err) {
          if (err instanceof TokenExpiradoError) throw err;
          falhas++;
        }
        progresso?.(++n, faltam.length);
      }
      if (falhas) throw new Error(`${falhas} documento(s) não baixaram. Tente de novo com Wi-Fi.`);
    };
    const lote = (loteDocs.current ?? Promise.resolve()).catch(() => {}).then(rodar);
    loteDocs.current = lote;
    return lote;
  }, []);

  const sincronizar = useCallback(
    async (token: string) => {
      const ler = async () => {
        const ids = await acharIds(token);
        return Promise.all([
          lerRoteiro(token, ids),
          estado.current.usuario ? Promise.resolve(estado.current.usuario) : lerUsuario(token),
          listarArvore(token, ids.pasta),
          podeEditarPlanilha(token, ids.roteiro),
        ]);
      };
      let resultado;
      try {
        resultado = await ler();
      } catch (err) {
        // A planilha ou a pasta pode ter sido recriada: esquece os IDs guardados e procura de novo pelo nome.
        if (!(err instanceof SemAcessoError)) throw err;
        await kvSet('ids', null);
        resultado = await ler();
      }
      const [roteiro, usuario, arvore, podeEditar] = resultado;
      const agoraMs = Date.now();
      // Planilha esvaziada ou cabeçalho renomeado: melhor ficar com a cópia boa.
      const atual = estado.current.roteiro;
      if (atual && (!roteiro.dias.length || !roteiro.itens.length)) {
        throw new Error('A planilha veio sem dias ou itens. Mantive a última cópia boa.');
      }
      if (atual) await kvSet('roteiroAnterior', atual);
      await Promise.all([
        kvSet('roteiro', roteiro),
        kvSet('usuario', usuario),
        kvSet('arvore', arvore),
        kvSet('podeEditar', podeEditar),
        kvSet('atualizadoEm', agoraMs),
      ]);
      patch({ roteiro, usuario, arvore, podeEditar, atualizadoEm: agoraMs, sync: 'ocioso', erro: undefined });
      estado.current = { ...estado.current, roteiro, arvore };
      void baixarPendentes(token).catch(() => {
        /* tenta de novo na próxima sincronização */
      });
      // Finanças: só aparece se esta conta abrir a Financas 2.0. Falhar aqui não atrapalha o resto.
      try {
        const financas = await lerFinancas(token, roteiro.viagem.embarque_data);
        await kvSet('financas', financas);
        patch({ financas });
      } catch {
        /* mantém a última leitura guardada */
      }
    },
    [patch, baixarPendentes],
  );

  const tratarErro = useCallback(
    async (err: unknown) => {
      if (err instanceof TokenExpiradoError) {
        esquecerToken();
        patch({ sync: 'precisa_login' });
      } else if (err instanceof SemAcessoError) {
        await kvSet('ids', null);
        patch({ sync: 'sem_acesso', erro: err.message });
      } else {
        patch({ sync: 'erro', erro: err instanceof Error ? err.message : String(err) });
      }
    },
    [patch],
  );

  // Renovação da chave do Google (dura 1 h): no próximo toque na tela, sem escolher conta.
  const armado = useRef(false);
  const renovarNoToque = useCallback(() => {
    if (armado.current || !navigator.onLine) return;
    armado.current = true;
    prepararLogin();
    const aoTocar = () => {
      armado.current = false;
      if (tokenAgora() || estado.current.fonte !== 'google' || !navigator.onLine) return;
      const pedido = entrar(true, estado.current.usuario?.email); // abre já, dentro do toque
      patch({ sync: 'carregando' });
      pedido
        .then((token) => sincronizar(token))
        .catch(() => patch({ sync: 'precisa_login' }));
    };
    window.addEventListener('pointerdown', aoTocar, { once: true, capture: true });
  }, [patch, sincronizar]);

  const atualizar = useCallback(
    async (interativo = false) => {
      if (estado.current.fonte !== 'google' || !navigator.onLine) return;
      const token = tokenAgora();
      if (!token) {
        if (!interativo) {
          renovarNoToque();
          return;
        }
        // Botão "Entrar de novo" / "Atualizar agora": abre a janela na hora (sem esperar nada antes).
        const pedido = entrar(false, estado.current.usuario?.email);
        patch({ sync: 'carregando' });
        try {
          await sincronizar(await pedido);
        } catch (err) {
          await tratarErro(err);
        }
        return;
      }
      patch({ sync: 'carregando' });
      try {
        await sincronizar(token);
      } catch (err) {
        if (err instanceof TokenExpiradoError) {
          esquecerToken();
          patch({ sync: 'ocioso' });
          renovarNoToque();
        } else {
          await tratarErro(err);
        }
      }
    },
    [patch, sincronizar, tratarErro, renovarNoToque],
  );

  // Ao voltar para o app (ou reconectar), atualiza se a última leitura tiver mais de 15 min.
  useEffect(() => {
    if (!e.pronto || e.fonte !== 'google') return;
    prepararLogin();
    const talvez = () => {
      if (document.visibilityState !== 'visible') return;
      const ultima = estado.current.atualizadoEm ?? 0;
      if (Date.now() - ultima > 15 * 60000 && estado.current.sync !== 'carregando') void atualizar(false);
    };
    document.addEventListener('visibilitychange', talvez);
    window.addEventListener('online', talvez);
    // Perto de vencer a chave, já deixa a renovação pronta para o próximo toque.
    const vence = tokenExpiraEm();
    const t = vence ? setTimeout(renovarNoToque, Math.max(0, vence - Date.now() - 5 * 60000)) : undefined;
    return () => {
      document.removeEventListener('visibilitychange', talvez);
      window.removeEventListener('online', talvez);
      if (t) clearTimeout(t);
    };
  }, [e.pronto, e.fonte, e.atualizadoEm, atualizar, renovarNoToque]);

  // Ao abrir com internet, atualiza em segundo plano.
  const jaTentou = useRef(false);
  useEffect(() => {
    if (e.pronto && e.fonte === 'google' && !jaTentou.current) {
      jaTentou.current = true;
      void atualizar(false);
    }
  }, [e.pronto, e.fonte, atualizar]);

  const api = useMemo<Api>(
    () => ({
      ...e,
      async usarExemplo() {
        await kvSet('fonte', 'demo');
        patch({ fonte: 'demo', roteiro: exemplo, sync: 'ocioso' });
      },
      async entrarGoogle() {
        const pedido = entrar(false);
        patch({ sync: 'carregando', erro: undefined });
        try {
          const token = await pedido;
          await kvSet('fonte', 'google');
          patch({ fonte: 'google' });
          await sincronizar(token);
        } catch (err) {
          await tratarErro(err);
        }
      },
      atualizar,
      marcar(chave, feito) {
        setE((s) => {
          const feitos = { ...s.feitos };
          if (feito) feitos[chave] = agora();
          else delete feitos[chave];
          void kvSet('feitos', feitos);
          return { ...s, feitos };
        });
      },
      resolver(ref) {
        return resolverComprovante(ref, estado.current.arvore);
      },
      async procurarDeNovo() {
        // Documento enviado depois da última atualização: relê as pastas.
        const token = tokenAgora();
        if (!token || !navigator.onLine) return;
        const ids = await kvGet<{ pasta?: string }>('ids');
        if (!ids?.pasta) return;
        const arvore = await listarArvore(token, ids.pasta);
        await kvSet('arvore', arvore);
        setE((x) => ({ ...x, arvore }));
      },
      async abrirArquivo(arq) {
        const local = await arquivoGet(arq.id);
        const abrir = (blob: Blob, mime: string) => ({ ok: true as const, url: URL.createObjectURL(blob), mime, nome: arq.nome });
        const emDia = !!local && (!arq.modifiedTime || local.versao === arq.modifiedTime);
        if (local && emDia) return abrir(local.blob, local.mime);
        const token = tokenAgora();
        if (!navigator.onLine || !token) {
          if (local) return abrir(local.blob, local.mime); // cópia antiga é melhor que nada
          if (!navigator.onLine) return { ok: false, motivo: 'Sem internet, e este documento ainda não foi baixado para o aparelho.' };
          renovarNoToque();
          return { ok: false, motivo: 'A conexão com o Google expirou. Toque em qualquer lugar para reconectar e abra de novo.' };
        }
        try {
          const blob = await baixarArquivo(token, arq.id);
          try {
            await arquivoSet(arq.id, blob, arq.mimeType, arq.modifiedTime);
            setE((s) => ({ ...s, baixados: { ...s.baixados, [arq.id]: arq.modifiedTime ?? '' } }));
          } catch {
            /* sem espaço: abre assim mesmo */
          }
          return abrir(blob, arq.mimeType);
        } catch (err) {
          if (local) return abrir(local.blob, local.mime);
          return { ok: false, motivo: err instanceof Error ? err.message : 'Erro ao abrir' };
        }
      },
      async baixarTudo(progresso) {
        const s = estado.current;
        if (s.fonte !== 'google') return;
        const token = tokenAgora() ?? (await entrar(false, s.usuario?.email));
        await baixarPendentes(token, progresso);
      },
      async lancarGasto(novo) {
        const fila = [...((await kvGet<Gasto[]>('filaGastos')) ?? []), novo];
        await kvSet('filaGastos', fila);
        setE((x) => ({ ...x, gastos: fila }));
      },
      async descartarGasto(uid) {
        const fila = ((await kvGet<Gasto[]>('filaGastos')) ?? []).filter((g) => g.uid !== uid);
        await kvSet('filaGastos', fila);
        setE((x) => ({ ...x, gastos: fila }));
      },
      enviarGastos(pedirPermissao, antes) {
        const s = estado.current;
        if (s.fonte === 'demo') return Promise.resolve({ ok: false as const, motivo: 'Modo exemplo: o gasto fica só neste aparelho.' });
        if (!navigator.onLine) return Promise.resolve({ ok: false as const, motivo: 'Sem internet. Guardei no aparelho.' });
        const token = tokenAgora();
        const pronto = token && tokenPodeEscrever();
        if (!pronto && !pedirPermissao) return Promise.resolve({ ok: false as const, motivo: 'Guardado. Toque em Enviar para gravar.' });
        // Pede a permissão já, dentro do toque (senão o Safari bloqueia a janela).
        const pedido = pronto ? Promise.resolve(token) : entrar(false, s.usuario?.email, true);
        return (async () => {
          try {
            await antes;
            const t = await pedido;
            if (!tokenPodeEscrever()) return { ok: false as const, motivo: 'O Google não deu permissão para editar. O gasto segue guardado.' };
            await enviarFila(t);
            const restantes = (await kvGet<Gasto[]>('filaGastos')) ?? [];
            setE((x) => ({ ...x, gastos: restantes }));
            void atualizar(false);
            return { ok: true as const };
          } catch (err) {
            if (err instanceof TokenExpiradoError) esquecerToken();
            const restantes = (await kvGet<Gasto[]>('filaGastos')) ?? [];
            setE((x) => ({ ...x, gastos: restantes }));
            return { ok: false as const, motivo: `${err instanceof Error ? err.message : 'Erro ao gravar'} O gasto segue guardado.` };
          }
        })();
      },
      concluirPendencia(itemId, novoStatus) {
        const s = estado.current;
        const aplicarLocal = async () => {
          setE((x) => {
            if (!x.roteiro) return x;
            const roteiro = { ...x.roteiro, itens: x.roteiro.itens.map((i) => (i.id === itemId ? { ...i, status: novoStatus } : i)) };
            if (x.fonte === 'google') void kvSet('roteiro', roteiro);
            return { ...x, roteiro };
          });
        };
        if (s.fonte === 'demo') {
          return aplicarLocal().then(() => ({ ok: true as const }));
        }
        if (!navigator.onLine) {
          return Promise.resolve({ ok: false as const, motivo: 'Sem internet. Conclua quando tiver sinal: a planilha precisa ser atualizada online.' });
        }
        // Se ainda não temos permissão de escrita, pede AGORA (dentro do toque, para o Safari não bloquear).
        const token = tokenAgora();
        const pedido = token && tokenPodeEscrever() ? Promise.resolve(token) : entrar(false, s.usuario?.email, true);
        return (async () => {
          try {
            const t = await pedido;
            if (!tokenPodeEscrever()) {
              return { ok: false as const, motivo: 'O Google não deu permissão para editar a planilha. Tente de novo e marque a opção de editar.' };
            }
            const ids = await kvGet<{ roteiro?: string }>('ids');
            if (!ids?.roteiro) return { ok: false as const, motivo: 'Planilha Roteiro não encontrada. Toque em Atualizar agora e tente de novo.' };
            await gravarStatusItem(t, ids.roteiro, itemId, novoStatus);
            await aplicarLocal();
            void atualizar(false); // relê a planilha em segundo plano para confirmar
            return { ok: true as const };
          } catch (err) {
            if (err instanceof SemPermissaoEscritaError) {
              setE((x) => ({ ...x, podeEditar: false }));
              void kvSet('podeEditar', false);
            }
            if (err instanceof TokenExpiradoError) esquecerToken();
            return { ok: false as const, motivo: err instanceof Error ? err.message : 'Erro ao gravar' };
          }
        })();
      },
      concluirAcao(numero) {
        const s = estado.current;
        if (!navigator.onLine) {
          return Promise.resolve({ ok: false as const, motivo: 'Sem internet. Conclua quando tiver sinal: a Financas 2.0 precisa ser atualizada online.' });
        }
        const token = tokenAgora();
        const pedido = token && tokenPodeEscrever() ? Promise.resolve(token) : entrar(false, s.usuario?.email, true);
        return (async () => {
          try {
            const t = await pedido;
            if (!tokenPodeEscrever()) {
              return { ok: false as const, motivo: 'O Google não deu permissão para editar. Tente de novo e marque a opção de editar.' };
            }
            await gravarStatusAcao(t, numero, 'Feito');
            setE((x) => {
              if (!x.financas) return x;
              const financas = { ...x.financas, acoes: x.financas.acoes.filter((a) => a.numero !== numero) };
              void kvSet('financas', financas);
              return { ...x, financas };
            });
            return { ok: true as const };
          } catch (err) {
            if (err instanceof TokenExpiradoError) esquecerToken();
            return { ok: false as const, motivo: err instanceof Error ? err.message : 'Erro ao gravar' };
          }
        })();
      },
      registrarAbertura(datas) {
        setE((x) => {
          const novas = datas.filter((d) => !x.aberturas.includes(d));
          if (!novas.length) return x;
          const aberturas = [...x.aberturas, ...novas];
          void kvSet('aberturas', aberturas);
          return { ...x, aberturas };
        });
      },
      ganharConquistas(ids) {
        setE((x) => {
          const novas = ids.filter((id) => !x.conquistas[id]);
          if (!novas.length) return x;
          const conquistas = { ...x.conquistas };
          for (const id of novas) conquistas[id] = agora();
          void kvSet('conquistas', conquistas);
          return { ...x, conquistas };
        });
      },
      async sairEApagar() {
        await sair();
        await apagarTudo();
        location.replace(location.pathname);
      },
      setAjuste(k, v) {
        if (k === 'som') usarSom(v as boolean); // já, dentro do toque: o iPhone só libera o áudio assim
        setE((s) => {
          const ajustes = { ...s.ajustes, [k]: v, ...(k === 'som' && { somEscolhido: true }) };
          void kvSet('ajustes', ajustes);
          return { ...s, ajustes };
        });
      },
    }),
    [e, patch, atualizar, sincronizar, tratarErro, renovarNoToque, baixarPendentes],
  );

  // Pede ao navegador para não apagar os comprovantes quando faltar espaço.
  useEffect(() => {
    void navigator.storage?.persist?.().catch(() => {});
  }, []);

  // Gastos guardados sem sinal: tenta enviar quando a internet volta ou após sincronizar.
  const { gastos, online, fonte, atualizadoEm } = e;
  useEffect(() => {
    const token = tokenAgora();
    if (fonte !== 'google' || !online || !gastos.length || !token || !tokenPodeEscrever()) return;
    void enviarFila(token)
      .catch(() => {})
      .then(async () => {
        const restantes = (await kvGet<Gasto[]>('filaGastos')) ?? [];
        setE((x) => ({ ...x, gastos: restantes }));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, fonte, atualizadoEm]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStore fora do StoreProvider');
  return c;
}
