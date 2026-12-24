// Ações da Gastronomia que só existem no aparelho: "Comi aqui!", "Comemos em outro lugar" e "Vamos aqui".
// Nada disso é gravado na planilha: fica no IndexedDB junto dos "feitos".
import { useMemo } from 'react';
import type { OpcaoGastro, Refeicao } from '../types';
import { useStore } from './store';
import { useUi } from './ui';
import { lancarMoeda } from './hooks';
import { soltarConfete, vibrar } from './fx';
import { som } from './som';
import {
  BONUS_EXPLORADOR, blocosDoDia, chaveComida, chaveVamos, COMEU_FORA, explorador, ROTULO_REFEICAO,
} from './gastronomia';

function centro(el: Element) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export function useGastroAcoes() {
  const { feitos, marcar, roteiro, ajustes } = useStore();
  const ui = useUi();
  return useMemo(() => {
    const chavesDa = (prefixo: string, data: string, r: Refeicao) =>
      Object.keys(feitos).filter((k) => k.startsWith(`${prefixo}:${data}:${r}:`));

    /** Depois de marcar, avisa se o dia virou "Dia de explorador". */
    const conferirExplorador = (data: string, r: Refeicao, chaveNova: string) => {
      if (!roteiro) return;
      const dia = roteiro.dias.find((d) => d.data === data);
      if (!dia) return;
      const antes = explorador(roteiro, dia, blocosDoDia(roteiro, data, feitos));
      const depois = explorador(roteiro, dia, blocosDoDia(roteiro, data, { ...feitos, [chaveNova]: Date.now() }));
      if (!antes && depois) {
        ui.aviso(`Dia de explorador! +${BONUS_EXPLORADOR} moedas`);
        soltarConfete(ajustes.animReduzidas);
      }
      void r;
    };

    return {
      comiAqui(op: OpcaoGastro, alvo: Element) {
        for (const k of chavesDa('comi', op.data, op.refeicao)) marcar(k, false);
        const nova = chaveComida(op.data, op.refeicao, op.id);
        marcar(nova, true);
        const { x, y } = centro(alvo);
        lancarMoeda(x, y, op.moedas);
        vibrar();
        som((b) => b.moeda());
        ui.aviso(`Bom apetite! +${op.moedas} moedas`);
        conferirExplorador(op.data, op.refeicao, nova);
      },
      comemosFora(data: string, r: Refeicao) {
        for (const k of chavesDa('comi', data, r)) marcar(k, false);
        const nova = chaveComida(data, r, COMEU_FORA);
        marcar(nova, true);
        ui.aviso('Anotado: comeram em outro lugar (sem moedas).');
        conferirExplorador(data, r, nova);
      },
      desfazerComida(data: string, r: Refeicao) {
        for (const k of chavesDa('comi', data, r)) marcar(k, false);
      },
      vamosAqui(op: OpcaoGastro) {
        for (const k of chavesDa('vamos', op.data, op.refeicao)) marcar(k, false);
        marcar(chaveVamos(op.data, op.refeicao, op.id), true);
        ui.aviso(`${ROTULO_REFEICAO[op.refeicao]}: ${op.nome}${op.hora ? ` às ${op.hora}` : ''} entrou no dia`);
      },
      desfazerVamos(data: string, r: Refeicao) {
        for (const k of chavesDa('vamos', data, r)) marcar(k, false);
      },
    };
  }, [feitos, marcar, roteiro, ui, ajustes.animReduzidas]);
}
