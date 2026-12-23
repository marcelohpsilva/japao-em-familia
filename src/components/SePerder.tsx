// Item 14: cartão "Se a gente se perder". Só mostra informações (não liga sozinho).
import type { Dia, Roteiro } from '../types';
import { FRASE_PERDIDO, hotelDaNoite, pontoEncontroDoDia, telefonesDaFamilia } from '../lib/seperder';
import { linkTelefone, useUi } from '../lib/ui';
import { Folha } from './Overlays';
import { Icone } from './Icone';

export function SePerder({ roteiro, dia, aberta, onFechar }: { roteiro: Roteiro; dia: Dia; aberta: boolean; onFechar(): void }) {
  const ui = useUi();
  const ponto = pontoEncontroDoDia(roteiro, dia.data);
  const hotel = hotelDaNoite(roteiro, dia);
  const familia = telefonesDaFamilia(roteiro);
  return (
    <Folha aberta={aberta} onFechar={onFechar} titulo="Se a gente se perder">
      <h2>Se a gente se perder</h2>
      <section className="perder-bloco perder-ponto">
        <h3><Icone n="encontro" /> Ponto de encontro de hoje</h3>
        <p className="perder-grande">{ponto ?? 'Sem ponto combinado: fique onde está e ligue.'}</p>
      </section>
      {hotel && (
        <section className="perder-bloco">
          <h3><Icone n="hotel" /> Hotel desta noite</h3>
          <p className="perder-grande">{hotel.nome}</p>
          {hotel.endereco_jp ? (
            <>
              <p className="perder-jp" lang="ja">{hotel.endereco_jp}</p>
              <button type="button" className="btn btn-primario" onClick={() => ui.abrirTaxi({ titulo: hotel.nome, endereco_jp: hotel.endereco_jp })}>
                <Icone n="taxi" /> Mostrar ao taxista
              </button>
            </>
          ) : (
            <p className="legenda">Endereço em japonês não encontrado na planilha.</p>
          )}
        </section>
      )}
      <section className="perder-bloco">
        <h3><Icone n="telefone" /> Telefones da família</h3>
        {familia.length ? (
          <ul className="perder-fones">
            {familia.map((c) => (
              <li key={c.nome}>
                <span className="perder-nome">{c.nome}</span>
                <a className="perder-numero" href={linkTelefone(c.telefone) ?? undefined}>{c.telefone}</a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="legenda">Cadastre os telefones na aba Contatos com tipo "familia".</p>
        )}
      </section>
      <section className="perder-bloco perder-frase">
        <h3><Icone n="fala" /> Mostre esta frase</h3>
        <p className="perder-jp" lang="ja">{FRASE_PERDIDO.jp}</p>
        <p className="perder-romaji" lang="ja-Latn">{FRASE_PERDIDO.romaji}</p>
        <p className="perder-pt">{FRASE_PERDIDO.pt}</p>
      </section>
    </Folha>
  );
}
