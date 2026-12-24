/** Sorteio com semente: a mesma semente dá sempre a mesma sequência. */
export function sorteio(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** "2027-01-05" → número: a pista do dia é a mesma em todos os celulares da família. */
export const sementeDoDia = (data: string) => [...data].reduce((s, c) => (Math.imul(s, 31) + c.charCodeAt(0)) | 0, 7);
