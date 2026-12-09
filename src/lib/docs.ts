// Documentos citados na planilha × guardados no aparelho (Ajustes e "Pronto para offline").
import { useStore } from './store';
import { referenciasDoRoteiro } from './comprovantes';

/** Documentos citados na planilha × guardados no aparelho. */
export function useDocsNoAparelho() {
  const s = useStore();
  const relacao = referenciasDoRoteiro(s.roteiro?.itens ?? []).map((ref) => ({ ref, ...s.resolver(ref) }));
  const arquivos = [...new Map(relacao.flatMap((r) => r.arquivos).map((a) => [a.id, a])).values()];
  const tamanho = arquivos.reduce((t, a) => t + Number(a.size ?? 0), 0);
  const jaBaixados = arquivos.filter((a) => s.baixados.has(a.id)).length;
  return { relacao, arquivos, tamanho, jaBaixados };
}
