import type { ArquivoDrive } from './comprovantes';

/** A cópia do aparelho existe e é a mesma versão que está no Drive? */
export function copiaEmDia(salvos: Record<string, string>, a: ArquivoDrive): boolean {
  return a.id in salvos && (!a.modifiedTime || salvos[a.id] === a.modifiedTime);
}
