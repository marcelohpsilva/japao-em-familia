// Carimbo de estação (eki stamp): no Japão, estações e atrações têm um carimbo para colecionar.
// Aqui cada dia concluído ganha o seu.
import { useId } from 'react';
import type { CenaId } from '../cena/cenas';
import type { Mundo } from '../types';
import { acaso } from '../cena/papel';

const KANJI: Record<CenaId, string> = {
  partida: '旅', voo: '空', osaka: '大阪', estudio: '園', praia: '長島', nara: '奈良', luzes: '光', fuji: '富士', velocidade: '山', porto: '港', castelo: '城', shibuya: '渋谷', mirante: '祭', baia: '湾', toquio: '東京',
};
const TINTA: Record<Mundo, string> = { osaka: '#D63B22', fuji: '#1C5FB8', toquio: '#B42468', voo: '#3A4FA0' };
const MES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

export function Carimbo({ cena, mundo, data, nome, size = 72, className = '' }: { cena: CenaId; mundo: Mundo; data: string; nome: string; size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  const k = KANJI[cena];
  const semente = Number(data.replace(/-/g, '')) % 997;
  const dia = `${Number(data.slice(8, 10))} ${MES[Number(data.slice(5, 7)) - 1]} ${data.slice(0, 4)}`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`carimbo ${className}`} style={{ color: TINTA[mundo] }} role="img" aria-label={`Carimbo: ${nome}, ${dia}`}>
      <defs>
        <path id={`a${id}`} d="M50 50 m-35.5 0 a35.5 35.5 0 1 1 71 0" />
        <path id={`b${id}`} d="M50 50 m-41.5 0 a41.5 41.5 0 0 0 83 0" />
        {/* falhas de tinta, como num carimbo de verdade */}
        <mask id={`m${id}`}>
          <rect width="100" height="100" fill="#fff" />
          {Array.from({ length: 34 }, (_, i) => (
            <circle key={i} cx={acaso(semente + i) * 100} cy={acaso(semente + i + 200) * 100} r={0.4 + acaso(semente + i + 90) * 1.3} fill="#000" opacity={0.75} />
          ))}
        </mask>
      </defs>
      <g mask={`url(#m${id})`} fill="currentColor">
        <circle cx="50" cy="50" r="46.5" fill="none" stroke="currentColor" strokeWidth="3.4" />
        <circle cx="50" cy="50" r="31" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <text fontSize={Math.min(9.5, 146 / nome.slice(0, 26).length)} fontWeight="800" letterSpacing=".3" fontFamily="var(--f-texto)"><textPath href={`#a${id}`} startOffset="50%" textAnchor="middle">{nome.replace(/\s*→\s*/, '-').toUpperCase().slice(0, 26)}</textPath></text>
        <text fontSize="9" fontWeight="800" letterSpacing="1" fontFamily="var(--f-texto)"><textPath href={`#b${id}`} startOffset="50%" textAnchor="middle">{dia}</textPath></text>
        <text x="50" y={k.length > 1 ? 58.5 : 64} fontSize={k.length > 1 ? 24 : 38} textAnchor="middle" fontFamily="var(--f-titulo)" lang="ja">{k}</text>
      </g>
    </svg>
  );
}
