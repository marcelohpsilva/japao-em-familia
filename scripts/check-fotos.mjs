// Confere se cada título de foto da aba Gastronomia tem imagem na Wikipédia.
// Uso: npm run check:fotos -- caminho/da/aba-gastronomia.csv
// (No Google Sheets: Arquivo > Fazer download > CSV, com a aba Gastronomia aberta.)
// O CSV tem dados da viagem: guarde fora do repositório ou em dados-locais/ (já ignorado pelo git).
import { readFileSync } from 'node:fs';

const arquivo = process.argv[2] ?? 'dados-locais/gastronomia.csv';

/** CSV simples com aspas e vírgulas dentro de aspas. */
function lerCsv(texto) {
  const linhas = [];
  let campo = '';
  let linha = [];
  let aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === ',') { linha.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      linha.push(campo); campo = '';
      if (linha.some((x) => x !== '')) linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  linha.push(campo);
  if (linha.some((x) => x !== '')) linhas.push(linha);
  return linhas;
}

let texto;
try {
  texto = readFileSync(arquivo, 'utf8').replace(/^﻿/, '');
} catch {
  console.error(`Não achei "${arquivo}". Baixe a aba Gastronomia como CSV e passe o caminho.`);
  process.exit(2);
}
const [cab, ...dados] = lerCsv(texto);
const colunas = cab.map((c, i) => [c.trim().toLowerCase(), i]).filter(([c]) => /^prato\d_foto_wiki$/.test(c)).map(([, i]) => i);
const idCol = cab.findIndex((c) => c.trim().toLowerCase() === 'id');
const cozCol = cab.findIndex((c) => c.trim().toLowerCase() === 'cozinha');
if (!colunas.length) {
  console.error('Não achei colunas prato1_foto_wiki, prato2_foto_wiki ou prato3_foto_wiki no cabeçalho.');
  process.exit(2);
}

// título → linhas onde aparece (para você saber o que corrigir)
const titulos = new Map();
for (const l of dados) {
  for (const i of colunas) {
    const t = (l[i] ?? '').trim();
    if (!t) continue;
    if (!titulos.has(t)) titulos.set(t, { ids: [], cozinhas: new Set() });
    const e = titulos.get(t);
    if (idCol >= 0 && l[idCol]) e.ids.push(l[idCol]);
    if (cozCol >= 0 && l[cozCol]) e.cozinhas.add(l[cozCol]);
  }
}

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** A Wikipédia limita pedidos seguidos (429): espera e tenta de novo. */
async function resumo(lingua, titulo, tentativa = 0) {
  try {
    const r = await fetch(`https://${lingua}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titulo.replace(/ /g, '_'))}`, {
      headers: { 'User-Agent': 'japao-em-familia-check-fotos/1.0 (verificação de títulos)' },
    });
    if (r.status === 404) return 'sem_foto';
    if (r.status === 429 && tentativa < 5) {
      await espera((Number(r.headers.get('retry-after')) || 2 ** tentativa) * 1000);
      return resumo(lingua, titulo, tentativa + 1);
    }
    if (!r.ok) return `erro ${r.status}`;
    const j = await r.json();
    return j.thumbnail?.source ? 'ok' : 'sem_foto';
  } catch (e) {
    return `erro ${e.cause?.code ?? e.message}`;
  }
}

const lista = [...titulos.entries()];
const faltam = [];
const erros = [];
let ok = 0;
let i = 0;
async function trabalhador() {
  while (i < lista.length) {
    const [t, info] = lista[i++];
    await espera(250);
    let r = await resumo('en', t);
    if (r !== 'ok') {
      const pt = await resumo('pt', t);
      if (pt === 'ok') r = 'ok';
      else if (r === 'sem_foto' && pt.startsWith('erro')) r = 'sem_foto';
    }
    if (r === 'ok') ok++;
    else if (r === 'sem_foto') faltam.push([t, info]);
    else erros.push([t, r]);
  }
}
await Promise.all([trabalhador(), trabalhador()]);

console.log(`${titulos.size} títulos únicos: ${ok} com foto, ${faltam.length} sem foto, ${erros.length} com erro de rede.`);
if (faltam.length) {
  console.log('\nCorrigir na planilha (o cartão mostra um quadrado colorido enquanto isso):');
  for (const [t, info] of faltam.sort((a, b) => a[0].localeCompare(b[0]))) {
    console.log(`  - "${t}"  (linhas: ${[...new Set(info.ids)].join(', ') || '?'})`);
  }
}
if (erros.length) {
  console.log('\nNão deu para conferir (rede ou bloqueio); rode de novo:');
  for (const [t, r] of erros) console.log(`  - "${t}": ${r}`);
}
process.exit(faltam.length || erros.length ? 1 : 0);
