// Termos e Privacidade (G9): o que o app envia para o Google ao mostrar as fotos reais.
export function Termos() {
  return (
    <div className="termos">
      <h1 className="tela-titulo">Termos e Privacidade</h1>
      <section className="cartao-toy bloco">
        <h2 className="secao-titulo">Fotos reais dos restaurantes</h2>
        <p>
          As fotos reais vêm do <b>Google Maps</b>. Elas só carregam quando o aparelho está com internet e você abre o cartão de um restaurante.
          Cada foto mostra o nome de quem tirou e fica só na tela: o app não guarda nenhuma foto do Google.
        </p>
        <p>Para buscar as fotos, o aparelho envia ao Google o código do lugar (ou o nome, a área e a palavra "Japan", na busca automática do lugar; o código achado fica guardado só neste aparelho) e a chave do app. Nenhum dado seu ou da viagem vai junto.</p>
        <p>
          <a href="https://cloud.google.com/maps-platform/terms" target="_blank" rel="noreferrer">Termos do Google Maps Platform</a>
        </p>
        <p>
          <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Política de Privacidade do Google</a>
        </p>
      </section>
      <section className="cartao-toy bloco">
        <h2 className="secao-titulo">Fotos dos pratos</h2>
        <p>As fotos ilustrativas dos pratos vêm da Wikipédia e podem não ser do restaurante. Elas ficam guardadas no aparelho para você ver sem internet.</p>
      </section>
      <section className="cartao-toy bloco">
        <h2 className="secao-titulo">Comidas e moedas</h2>
        <p>"Comi aqui!" e "Vamos aqui" ficam só neste aparelho. Nada disso é escrito na planilha.</p>
      </section>
    </div>
  );
}
