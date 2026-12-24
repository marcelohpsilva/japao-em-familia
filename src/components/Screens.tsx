import { useEffect, useState } from 'react';
import type { Roteiro } from '../types';
import { useStore } from '../lib/store';
import { useUi, TEXTO_PAGAR, TEXTO_STATUS, ienes, linkTelefone } from '../lib/ui';
import { baixarIcs, itensComLembrete } from '../lib/ics';
import { BlocoAcoes } from './Acoes';
import { ehPendencia } from '../lib/pendencias';
import { PainelConquistas } from './Conquistas';
import { useDocsNoAparelho } from '../lib/docs';
import { ProntoOffline } from './ProntoOffline';
import { resumoDoDia, totalMoedas, fusoDoItem, cartoesDoDia } from '../lib/game';
import { dateInTz, formatDia, TZ_JAPAO, zonedToEpoch } from '../lib/time';
import { haQuanto } from '../lib/hooks';
import { CLIENT_ID, prepararLogin } from '../lib/google';
import { CartaoEmbarque, Countdown } from './Countdown';
import { AjustesLugares } from './AjustesLugares';
import { ConferirNoDia } from './ConferirNoDia';
import { DayView } from './DayView';
import { cenaDoDia } from '../cena/segredos';
import { pedirInclinacao, temInclinacao } from '../lib/inclinar';
import { useSegredos } from '../lib/segredosAchados';
import { PaginaDeCarimbos, PaginaDeSegredos } from './Album';
import { Moeda } from './Art';
import { Musubi } from './Musubi';
import { ConviteJogo } from './Jogos';
import { Icone } from './Icone';
import { Miniatura } from './Miniatura';
import { MusubiVivo } from './MusubiVivo';
import { Palco } from './Palco';

// ---------- Em que momento da viagem estamos ----------

export type Etapa = { tipo: 'antes' } | { tipo: 'durante'; data: string } | { tipo: 'depois' };

export function etapaAtual(roteiro: Roteiro, agoraMs: number): Etapa {
  const v = roteiro.viagem;
  const dataCasa = dateInTz(agoraMs, v.embarque_fuso);
  if (dataCasa < v.embarque_data) return { tipo: 'antes' };
  const inicioJapao = zonedToEpoch(v.inicio_japao, '00:00', TZ_JAPAO);
  const data = agoraMs < inicioJapao ? dataCasa : dateInTz(agoraMs, TZ_JAPAO);
  if (data > v.fim_viagem && dataCasa > v.fim_viagem) return { tipo: 'depois' };
  return { tipo: 'durante', data: data > v.fim_viagem ? v.fim_viagem : data };
}

/** Pendências do começo ao fim da viagem, na mesma ordem da tela Hoje dentro de cada dia. */
function pendenciasEmOrdem(roteiro: Roteiro) {
  const posicao = new Map<string, number>();
  for (const d of roteiro.dias) {
    cartoesDoDia(roteiro, d.data).forEach((c, k) => c.itens.forEach((i) => posicao.set(i.id, k)));
  }
  return roteiro.itens
    .filter(ehPendencia)
    .sort((a, b) => a.data.localeCompare(b.data) || (posicao.get(a.id) ?? 0) - (posicao.get(b.id) ?? 0));
}

// ---------- Hoje ----------

export function Hoje({ roteiro, agoraMs, dataEscolhida, setDataEscolhida, irPara }: {
  roteiro: Roteiro;
  agoraMs: number;
  dataEscolhida: string | null;
  setDataEscolhida(d: string | null): void;
  irPara(aba: 'pendencias' | 'album'): void;
}) {
  const ui = useUi();
  const etapa = etapaAtual(roteiro, agoraMs);
  const dataHoje = etapa.tipo === 'durante' ? etapa.data : null;
  const data = dataEscolhida ?? dataHoje;

  if (data) {
    return (
      <DayView
        roteiro={roteiro}
        data={data}
        agoraMs={agoraMs}
        ehHoje={data === dataHoje}
        onMudarDia={(d) => setDataEscolhida(d === dataHoje ? null : d)}
        antes={
          <>
            {dataEscolhida && dataEscolhida !== dataHoje && (
              <button type="button" className="voltar-hoje" onClick={() => setDataEscolhida(null)}>
                <Icone n="voltar" t={18} /> Voltar para {dataHoje ? 'hoje' : 'a contagem'}
              </button>
            )}
            {data === roteiro.viagem.embarque_data && !dataEscolhida && <CartaoEmbarque roteiro={roteiro} agoraMs={agoraMs} />}
            {dataHoje && !dataEscolhida && <ConferirNoDia roteiro={roteiro} hoje={dataHoje} />}
          </>
        }
      />
    );
  }

  if (etapa.tipo === 'depois') return <FimDeJogo roteiro={roteiro} abrirDia={setDataEscolhida} />;

  // Antes da viagem: contagem + prévia da primeira fase + pendências.
  const primeiroJapao = roteiro.dias.find((d) => d.mundo !== 'voo') ?? roteiro.dias[0];
  const pend = pendenciasEmOrdem(roteiro);
  return (
    <div className="antes">
      <Countdown roteiro={roteiro} agoraMs={agoraMs} />
      <div className="dia-corpo">
      {primeiroJapao && (
        <button type="button" className={`previa mundo-${primeiroJapao.mundo}`} onClick={() => setDataEscolhida(primeiroJapao.data)}>
          <Miniatura id={cenaDoDia(roteiro, primeiroJapao)} hora={19} w={132} h={132} zoom={1.1} />
          <span className="previa-texto">
            <span className="previa-titulo">Espie a primeira fase</span>
            <span className="previa-sub">{formatDia(primeiroJapao.data)}: {primeiroJapao.titulo}</span>
          </span>
          <Icone n="direita" />
        </button>
      )}
      <ConviteJogo id="placas" />
      <ProntoOffline />
      <ConferirNoDia roteiro={roteiro} hoje={dateInTz(agoraMs, roteiro.viagem.embarque_fuso)} />
      <ResumoAcoes hoje={dateInTz(agoraMs, roteiro.viagem.embarque_fuso)} irPara={() => irPara('pendencias')} />
      <section className="cartao-toy bloco">
        <h2 className="secao-titulo">Ainda falta resolver ({pend.length})</h2>
        {pend.length === 0 ? (
          <p>Tudo resolvido!</p>
        ) : (
          <>
          <ul className="lista-pend">
            {pend.slice(0, 5).map((i) => (
              <li key={i.id}>
                <button type="button" onClick={() => ui.abrirItem(i)}>
                  <span className="pend-titulo"><Icone n={i.tipo} t={18} /> {i.titulo}</span>
                  <span className="pend-meta">{formatDia(i.data)}</span>
                  <span className="selo selo-pendente">{TEXTO_STATUS[i.status]}</span>
                </button>
              </li>
            ))}
          </ul>
          {pend.length > 5 && (
            <button type="button" className="btn" onClick={() => irPara('pendencias')}>
              Ver todas as {pend.length} pendências
            </button>
          )}
          </>
        )}
      </section>
      </div>
    </div>
  );
}

/** Só para quem lê a Financas 2.0: quantas ações faltam e a próxima. */
function ResumoAcoes({ hoje, irPara }: { hoje: string; irPara(): void }) {
  const { financas } = useStore();
  const ui = useUi();
  if (!financas || !financas.acoes.length) return null;
  const atrasadas = financas.acoes.filter((a) => a.prazoData && a.prazoData < hoje).length;
  const proxima = financas.acoes[0];
  return (
    <section className="cartao-toy bloco bloco-acoes">
      <h2 className="secao-titulo">
        Ações Japão ({financas.acoes.length})
        {atrasadas > 0 && <span className="selo selo-urgente" style={{ marginLeft: 6 }}>{atrasadas} atrasada{atrasadas > 1 ? 's' : ''}</span>}
      </h2>
      <ul className="lista-pend">
        <li>
          <button type="button" onClick={() => ui.abrirAcao(proxima)}>
            <span className="pend-titulo">#{proxima.numero} · {proxima.acao}</span>
            <span className="pend-meta">{proxima.prazo ? `prazo ${proxima.prazo}` : ''}</span>
          </button>
        </li>
      </ul>
      <button type="button" className="btn" onClick={irPara}>Ver todas as ações</button>
    </section>
  );
}

function FimDeJogo({ roteiro, abrirDia }: { roteiro: Roteiro; abrirDia(d: string): void }) {
  const { feitos } = useStore();
  const achados = useSegredos();
  const moedas = totalMoedas(roteiro, feitos);
  const fases = roteiro.dias.map((d) => resumoDoDia(roteiro, d, feitos));
  const estrelasTot = fases.reduce((s, f) => s + f.estrelas, 0);
  const ultimo = roteiro.dias.filter((d) => d.mundo !== 'voo').pop() ?? roteiro.dias[0];
  return (
    <div className="fim">
      <Palco id={cenaDoDia(roteiro, ultimo)} hora={19.5}>
        <header className="palco-titulo">
          <div>
            <h1>Fim de jogo!</h1>
            <p>Vocês zeraram o Japão em família</p>
          </div>
        </header>
        <MusubiVivo roupa="padrao" expressao="feliz" falas={[{ texto: 'Que viagem! Abra o álbum para lembrar de cada dia.' }]} abertura={{ jp: 'ただいま', romaji: 'Tadaima', texto: 'Cheguei em casa' }} />
      </Palco>
      <ul className="fim-numeros">
        <li><Moeda size={34} /> <b>{moedas}</b> moedas</li>
        <li><Icone n="estrela" t={30} /> <b>{estrelasTot}</b> {estrelasTot === 1 ? 'estrela' : 'estrelas'}</li>
        <li><Icone n="lupa" t={30} /> <b>{Object.keys(achados).length}</b> segredos</li>
      </ul>
      <div className="dia-corpo">
        <PaginaDeCarimbos roteiro={roteiro} abrirDia={abrirDia} />
        <PaginaDeSegredos />
        <PainelConquistas />
      </div>
    </div>
  );
}

// ---------- Pendências ----------

export function Pendencias({ roteiro, agoraMs }: { roteiro: Roteiro; agoraMs: number }) {
  const ui = useUi();
  const pend = pendenciasEmOrdem(roteiro);
  const porData = new Map<string, typeof pend>();
  for (const i of pend) porData.set(i.data, [...(porData.get(i.data) ?? []), i]);

  return (
    <div className="pendencias">
      <h1 className="tela-titulo">Pendências</h1>
      <BlocoAcoes hoje={dateInTz(agoraMs, roteiro.viagem.embarque_fuso)} onAbrir={ui.abrirAcao} />
      <BlocoLembretes roteiro={roteiro} />
      {pend.length > 0 && <h2 className="secao-titulo" style={{ margin: '4px 4px 10px' }}>Do roteiro</h2>}
      {pend.length === 0 && (
        <div className="vazio">
          <Musubi pose="jump" />
          <p>Nada pendente. Tudo pronto!</p>
        </div>
      )}
      {[...porData.entries()].map(([data, itens]) => {
        // Sem horário: conta até o fim do dia.
        const inicio = zonedToEpoch(data, itens[0].hora_inicio ?? '23:59', fusoDoItem(itens[0], roteiro));
        const horas = (inicio - agoraMs) / 3600000;
        const urgente = horas < 48;
        return (
          <section key={data} className="cartao-toy bloco">
            <h2 className="secao-titulo">
              {formatDia(data)} {urgente && <span className="selo selo-urgente">{horas < 0 ? 'atrasado' : 'menos de 48 h'}</span>}
            </h2>
            <ul className="lista-pend">
              {itens.map((i) => (
                <li key={i.id}>
                  <button type="button" onClick={() => ui.abrirItem(i)}>
                    <span className="pend-titulo"><Icone n={i.tipo} t={18} /> {i.titulo}</span>
                    <span className="selo selo-pendente">{TEXTO_STATUS[i.status]}</span>
                    <span className="pend-meta">
                      {[i.local, i.custo_previsto_jpy !== undefined ? ienes(i.custo_previsto_jpy) : '', i.como_pagar ? TEXTO_PAGAR[i.como_pagar] : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

// ---------- Ajustes ----------

export function Ajustes() {
  const s = useStore();
  const [baixando, setBaixando] = useState<string | null>(null);
  // Cada nome da coluna "comprovante" → documentos achados nas pastas de Viagem-Japao.
  const { relacao, arquivos, tamanho, jaBaixados } = useDocsNoAparelho();
  const faltando = relacao.filter((r) => !r.arquivos.length).length;

  return (
    <div className="ajustes">
      <h1 className="tela-titulo">Ajustes</h1>
      <section className="cartao-toy bloco">
        <h2 className="secao-titulo">Conta</h2>
        {s.fonte === 'demo' ? (
          <>
            <p>Modo exemplo (dados fictícios).</p>
            {CLIENT_ID && <button type="button" className="btn btn-primario" onClick={s.entrarGoogle}>Entrar com Google</button>}
          </>
        ) : (
          <>
          <div className="conta">
            {s.usuario?.foto && <img src={s.usuario.foto} alt="" width={40} height={40} referrerPolicy="no-referrer" />}
            <div>
              <b>{s.usuario?.nome}</b>
              <br />
              <small>{s.usuario?.email}</small>
            </div>
          </div>
          <p className="legenda" style={{ textAlign: 'left' }}>
            Você continua conectado neste aparelho até tocar em "Sair". O Google renova o acesso a cada hora;
            o app faz isso sozinho no próximo toque, sem pedir senha.
          </p>
          </>
        )}
      </section>

      {s.fonte === 'google' && (
        <section className="cartao-toy bloco">
          <h2 className="secao-titulo">Dados</h2>
          <p>Última atualização: {haQuanto(s.atualizadoEm)}</p>
          <button type="button" className="btn" disabled={!s.online || s.sync === 'carregando'} onClick={() => s.atualizar(true)}>
            {s.sync === 'carregando' ? 'Atualizando…' : <><Icone n="atualizar" /> Atualizar agora</>}
          </button>
          <p>
            Documentos no aparelho: {jaBaixados} de {arquivos.length}
            {tamanho > 0 && ` (${(tamanho / 1048576).toFixed(1)} MB no total)`}
          </p>
          <button
            type="button"
            className="btn"
            disabled={!s.online || !!baixando}
            onClick={async () => {
              try {
                await s.baixarTudo((n, t) => setBaixando(`${n} de ${t}`));
                setBaixando(null);
              } catch (e) {
                setBaixando(null);
                alert(e instanceof Error ? e.message : 'Erro ao baixar');
              }
            }}
          >
            {baixando ? `Baixando ${baixando}…` : <><Icone n="baixar" /> Baixar tudo para offline</>}
          </button>
        </section>
      )}

      {s.fonte === 'google' && relacao.length > 0 && (
        <section className="cartao-toy bloco">
          <h2 className="secao-titulo">Comprovantes da planilha</h2>
          <p>
            {relacao.length - faltando} de {relacao.length} achados nas pastas de Viagem-Japao
            {faltando > 0 ? ` · ${faltando} não achado${faltando > 1 ? 's' : ''}` : ''}
          </p>
          <details>
            <summary>Ver onde cada um foi achado</summary>
            <ul className="lista-docs">
              {relacao.map((r) => (
                <li key={r.ref}>
                  <span className={r.arquivos.length ? 'doc-ok' : 'doc-falta'}><Icone n={r.arquivos.length ? 'feito' : 'fechar'} t={16} /></span>
                  <span>
                    <span className="doc-ref">{r.ref}</span>
                    <br />
                    <span className={r.arquivos.length ? 'doc-local' : 'doc-local doc-falta'}>
                      {r.arquivos.length
                        ? `${r.local}${r.arquivos.length > 1 ? ` (${r.arquivos.length} arquivos)` : ''}`
                        : 'não achado: suba o arquivo em qualquer pasta de Viagem-Japao ou ponha na planilha o nome exato do arquivo ou da pasta'}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}

      <ProntoOffline />

      <section className="cartao-toy bloco">
        <h2 className="secao-titulo">Preferências</h2>
        <fieldset className="escolha-tema">
          <legend>Tema</legend>
          <div className="segmentos" role="radiogroup" aria-label="Tema">
            {(
              [
                ['claro', 'Dia', 'sol'],
                ['neon', 'Noite', 'lua'],
                ['auto', 'Automático', 'relogio'],
              ] as const
            ).map(([valor, rotulo, icone]) => (
              <button
                key={valor}
                type="button"
                role="radio"
                aria-checked={(s.ajustes.tema ?? 'auto') === valor}
                className={(s.ajustes.tema ?? 'auto') === valor ? 'on' : ''}
                onClick={() => s.setAjuste('tema', valor)}
              >
                <Icone n={icone} t={18} /> {rotulo}
              </button>
            ))}
          </div>
          <small>Automático: noite das 17:30 às 05:00, na hora do Japão.</small>
        </fieldset>
        <label className="chave">
          <input type="checkbox" checked={s.ajustes.som} onChange={(e) => s.setAjuste('som', e.target.checked)} />
          <span>Som <small className="legenda">do Musubi, dos cenários e dos jogos</small></span>
        </label>
        <label className="chave">
          <input type="checkbox" checked={s.ajustes.animReduzidas} onChange={(e) => s.setAjuste('animReduzidas', e.target.checked)} />
          <span>Animações reduzidas</span>
        </label>
        {temInclinacao() && (
          <label className="chave">
            <input
              type="checkbox"
              checked={s.ajustes.inclinar}
              onChange={async (e) => {
                const quer = e.target.checked;
                // o iPhone pede permissão, e só dentro de um toque
                s.setAjuste('inclinar', quer && (await pedirInclinacao()));
              }}
            />
            <span>Mexer o cenário inclinando o celular</span>
          </label>
        )}
      </section>

      <AjustesLugares />

      <section className="cartao-toy bloco">
        <button
          type="button"
          className="btn btn-perigo"
          onClick={() => {
            if (confirm(`Sair e apagar todos os dados deste aparelho (roteiro, comprovantes, moedas)?${s.gastos.length ? ` ATENÇÃO: ${s.gastos.length} gasto(s) ainda não enviado(s) serão perdidos.` : ''}`)) void s.sairEApagar();
          }}
        >
          Sair e apagar dados deste aparelho
        </button>
      </section>
    </div>
  );
}

// ---------- Entrada ----------

export function Entrada() {
  const s = useStore();
  useEffect(() => prepararLogin(), []);
  return (
    <div className="entrada">
      <Musubi pose="jump" size={140} className="pula" />
      <h1>Japão em Família</h1>
      <p lang="ja" className="kanji-grande">日本</p>
      <p>Guia de bolso da viagem. Entre com a sua conta Google para ver o roteiro.</p>
      {CLIENT_ID ? (
        <button type="button" className="btn btn-primario btn-grande" onClick={s.entrarGoogle} disabled={s.sync === 'carregando'}>
          {s.sync === 'carregando' ? 'Entrando…' : 'Entrar com Google'}
        </button>
      ) : (
        <p className="aviso-box">Login Google ainda não configurado (falta o Client ID).</p>
      )}
      {s.sync === 'sem_acesso' && <p className="aviso-box">Sem acesso ao roteiro. Peça para quem organizou a viagem compartilhar a pasta Viagem-Japao com a sua conta.</p>}
      {s.sync === 'erro' && <p className="aviso-box">{s.erro}</p>}
      <button type="button" className="btn" onClick={s.usarExemplo}>Ver com dados de exemplo</button>
    </div>
  );
}

export function SemAcesso() {
  const s = useStore();
  return (
    <div className="entrada">
      <Musubi pose="sleep" size={120} />
      <h1>Sem acesso ao roteiro</h1>
      <p>Esta conta não consegue abrir a pasta Viagem-Japao. Peça para quem organizou a viagem compartilhar com você e tente de novo.</p>
      <button type="button" className="btn btn-primario" onClick={() => s.atualizar(true)}>Tentar de novo</button>
      <button type="button" className="btn" onClick={s.sairEApagar}>Sair</button>
    </div>
  );
}

// ---------- Lembretes no celular ----------

function BlocoLembretes({ roteiro }: { roteiro: Roteiro }) {
  const n = itensComLembrete(roteiro).length;
  if (!n) return null;
  return (
    <section className="cartao-toy bloco">
      <h2 className="secao-titulo">Lembretes no celular</h2>
      <p>
        Baixa um arquivo com os {n} itens importantes, cada um com alarme antes da hora. Abra o arquivo e toque em
        "Adicionar todos". O alarme toca mesmo sem internet e com o app fechado.
      </p>
      <button type="button" className="btn" onClick={() => baixarIcs(roteiro)}>
        Adicionar lembretes ao celular
      </button>
      <p className="legenda">Se o roteiro mudar, baixe de novo: os eventos são atualizados, não duplicados.</p>
    </section>
  );
}

// ---------- Contatos ----------

const ICONE_CONTATO: Record<string, string> = { hotel: 'hotel', emergencia: 'emergencia', familia: 'familia', transporte: 'transporte', servico: 'servico' };
const ORDEM_CONTATO = ['emergencia', 'familia', 'hotel', 'transporte', 'servico'];

export function Contatos({ roteiro }: { roteiro: Roteiro }) {
  const ui = useUi();
  const lista = [...roteiro.contatos].sort(
    (a, b) => (ORDEM_CONTATO.indexOf(a.tipo) + 9) % 9 - (ORDEM_CONTATO.indexOf(b.tipo) + 9) % 9,
  );
  return (
    <div className="contatos">
      <h1 className="tela-titulo">Contatos</h1>
      {lista.length === 0 && (
        <div className="vazio">
          <Musubi pose="idle" />
          <p>Nenhum contato na planilha ainda.</p>
        </div>
      )}
      <ul className="lista-contatos">
        {lista.map((c, i) => {
          const tel = linkTelefone(c.telefone);
          return (
            <li key={`${c.nome}-${i}`} className={`cartao-toy contato contato-${c.tipo}`}>
              <p className="contato-nome">
                <Icone n={ICONE_CONTATO[c.tipo] ?? 'mapa'} t={24} /> {c.nome}
              </p>
              {c.notas && <p className="contato-notas">{c.notas}</p>}
              <div className="item-botoes contato-botoes">
                {tel && (
                  <a className="btn-mini btn-ligar" href={tel}>
                    <Icone n="telefone" t={18} /> {c.telefone}
                  </a>
                )}
                {c.link_maps && (
                  <a className="btn-mini" href={c.link_maps} target="_blank" rel="noreferrer"><Icone n="mapa" t={18} /> Maps</a>
                )}
                {c.endereco_jp && (
                  <button type="button" className="btn-mini" onClick={() => ui.abrirTaxi({ titulo: c.nome, endereco_jp: c.endereco_jp })}>
                    <Icone n="taxi" t={18} /> Taxista
                  </button>
                )}
              </div>
              {!tel && c.tipo !== 'hotel' && <p className="legenda contato-sem-tel">Telefone ainda não confirmado</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
