// Inclinar o celular move o cenário. No iPhone o Safari só libera depois de um toque com permissão.
type ComPermissao = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

let liberado = false;

export function temInclinacao(): boolean {
  return typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && navigator.maxTouchPoints > 0;
}

/** Chamar dentro de um toque. Devolve se pode usar. */
export async function pedirInclinacao(): Promise<boolean> {
  if (liberado) return true;
  if (!temInclinacao()) return false;
  const D = DeviceOrientationEvent as ComPermissao;
  if (!D.requestPermission) return (liberado = true);
  try {
    liberado = (await D.requestPermission()) === 'granted';
  } catch {
    liberado = false;
  }
  return liberado;
}

/** Ouve a inclinação lateral (-1 a 1). O centro é a posição em que a pessoa já segura o celular. */
export function ouvirInclinacao(f: (v: number) => void): () => void {
  let meio: number | null = null;
  const h = (e: DeviceOrientationEvent) => {
    if (e.gamma === null) return;
    meio = meio === null ? e.gamma : meio + (e.gamma - meio) * 0.01;
    f((e.gamma - meio) / 22);
  };
  window.addEventListener('deviceorientation', h);
  return () => window.removeEventListener('deviceorientation', h);
}
