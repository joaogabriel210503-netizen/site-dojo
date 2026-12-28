// Gera as versões compactadas do site a partir dos arquivos legíveis, que continuam sendo os que se editam.
//
//   node site/ferramentas/compactar.mjs            gera tudo de novo (rode depois de mexer em css/estilos.css ou em js/*.js)
//   node site/ferramentas/compactar.mjs --conferir só confere se o que está no ar bate com os legíveis (sai com erro se não)
//
// O que sai daqui:
//   css/estilos.min.css   todo o css/estilos.css, compactado; carrega sem bloquear a primeira pintura
//   index.html            o CSS da primeira tela (cabeçalho, hero, letreiro e o começo da seção seguinte), compactado
//                         e embutido entre os marcadores css-primeira-tela; não edite esse trecho à mão
//   js/site.min.js        js/site.js com js/agenda.js e js/utm.js juntos
//   js/efeitos.min.js     js/efeitos.js, que carrega js/sol3d.min.js depois da página
//   js/sol3d.min.js, js/utm.min.js (este para a 404.html)
//   ?v=<hash> nos links desses arquivos no index.html e na 404.html, para o cache nunca servir versão velha.
//
// Usa o esbuild que já vem com o wrangler (npm root -g), sem instalar nada.
// Esta pasta não precisa ir para a publicação do site.

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const NAVEGADORES = ['chrome100', 'edge100', 'firefox100', 'safari15'];
const SO_CONFERIR = process.argv.includes('--conferir');

// Blocos (a parte do nome da classe antes de __ ou --) que aparecem na primeira tela do celular e do computador.
// Uma regra entra no CSS embutido quando todas as classes de um dos seus seletores são destes blocos;
// regras sem classe (html, body, :root, [hidden]...), @font-face e @keyframes entram sempre.
// Entrar a mais não muda nada: o estilos.min.css traz todas as regras de novo, na ordem original, e vale por último.
const BLOCOS_DA_PRIMEIRA_TELA = new Set([
  'site', 'site-icones', 'site-largura', 'site-secao', 'site-cabeca', 'site-contorno', 'site-pincelada', 'site-revela',
  'site-menu', 'site-faixa-moldura', 'site-faixa', 'site-trilho', 'site-whats-flutuante',
  'dc-sr', 'dc-icone', 'dc-rotulo', 'dc-lead', 'dc-btn', 'dc-redondo', 'dc-whats-flutuante', 'dc-menu', 'dc-marca',
  'dc-contorno', 'dc-titulo-secao', 'dc-faixa',
  'hero', 'comecando',
  'efeitos', 'is-visivel', 'is-escondido',
]);
// Ficam de fora, de propósito: o sol 3D (sol3d, is-3d) e a pausa das animações (is-pausado) só entram depois do load,
// quando o estilos.min.css já chegou.

const MARCADOR_INICIO = '<!-- css-primeira-tela:inicio -->';
const MARCADOR_FIM = '<!-- css-primeira-tela:fim -->';

/* ---------- Leitura do CSS em regras, sem perder strings nem comentários ---------- */

function pularStringOuComentario(css, posicao) {
  const caractere = css[posicao];
  if (caractere === '"' || caractere === "'") {
    let fim = posicao + 1;
    while (fim < css.length && css[fim] !== caractere) fim += css[fim] === '\\' ? 2 : 1;
    return fim + 1;
  }
  if (caractere === '/' && css[posicao + 1] === '*') {
    const fim = css.indexOf('*/', posicao + 2);
    if (fim === -1) throw new Error('Comentário sem fim no CSS, na posição ' + posicao + '.');
    return fim + 2;
  }
  return posicao;
}

// Devolve a lista de regras de um trecho: { cabeca, corpo, filhas }. filhas só existe em @media e @supports.
function lerRegras(css) {
  const regras = [];
  let posicao = 0;
  while (posicao < css.length) {
    const comeco = posicao;
    let parenteses = 0;
    while (posicao < css.length && !(parenteses === 0 && (css[posicao] === '{' || css[posicao] === ';'))) {
      const depois = pularStringOuComentario(css, posicao);
      if (depois !== posicao) { posicao = depois; continue; }
      if (css[posicao] === '(') parenteses += 1;
      if (css[posicao] === ')') parenteses -= 1;
      posicao += 1;
    }
    const cabeca = css.slice(comeco, posicao).replace(/\/\*[\s\S]*?\*\//g, '').trim();
    if (posicao >= css.length) {
      if (cabeca) throw new Error('Regra sem corpo no fim do CSS: ' + cabeca.slice(0, 60));
      break;
    }
    if (css[posicao] === ';') {
      regras.push({ cabeca, corpo: null });
      posicao += 1;
      continue;
    }
    const abre = posicao;
    let profundidade = 0;
    while (posicao < css.length) {
      const depois = pularStringOuComentario(css, posicao);
      if (depois !== posicao) { posicao = depois; continue; }
      if (css[posicao] === '{') profundidade += 1;
      if (css[posicao] === '}') {
        profundidade -= 1;
        if (profundidade === 0) break;
      }
      posicao += 1;
    }
    if (profundidade !== 0) throw new Error('Chaves desbalanceadas no CSS a partir de: ' + cabeca.slice(0, 60));
    const corpo = css.slice(abre + 1, posicao);
    const temFilhas = /^@(media|supports)\b/.test(cabeca);
    regras.push({ cabeca, corpo, filhas: temFilhas ? lerRegras(corpo) : undefined });
    posicao += 1;
  }
  return regras;
}

function separarSeletores(lista) {
  const seletores = [];
  let parenteses = 0;
  let atual = '';
  for (const caractere of lista) {
    if (caractere === '(') parenteses += 1;
    if (caractere === ')') parenteses -= 1;
    if (caractere === ',' && parenteses === 0) {
      seletores.push(atual.trim());
      atual = '';
    } else {
      atual += caractere;
    }
  }
  seletores.push(atual.trim());
  return seletores;
}

function blocoDaClasse(classe) {
  return classe.split('__')[0].split('--')[0];
}

function seletorEhDaPrimeiraTela(seletor) {
  const classes = [...seletor.matchAll(/\.([a-zA-Z_][\w-]*)/g)].map(([, classe]) => classe);
  return classes.every((classe) => BLOCOS_DA_PRIMEIRA_TELA.has(blocoDaClasse(classe)));
}

function regrasDaPrimeiraTela(regras) {
  return regras.flatMap((regra) => {
    if (regra.filhas) {
      const filhas = regrasDaPrimeiraTela(regra.filhas);
      return filhas.length ? [{ ...regra, filhas }] : [];
    }
    if (regra.cabeca.startsWith('@')) return [regra];
    return separarSeletores(regra.cabeca).some(seletorEhDaPrimeiraTela) ? [regra] : [];
  });
}

function escreverRegras(regras) {
  return regras.map((regra) => {
    if (regra.corpo === null) return regra.cabeca + ';';
    const corpo = regra.filhas ? escreverRegras(regra.filhas) : regra.corpo.trim();
    return regra.cabeca + ' { ' + corpo + ' }';
  }).join('\n');
}

/* ---------- esbuild ---------- */

function carregarEsbuild() {
  const exigir = createRequire(import.meta.url);
  const caminhos = [];
  try {
    caminhos.push(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'wrangler', 'node_modules', 'esbuild'));
  } catch (erro) {
    console.warn('Não consegui rodar "npm root -g" (' + erro.message + '); procuro o esbuild só pelo caminho do Node.');
  }
  caminhos.push(join(dirname(process.execPath), '..', 'lib', 'node_modules', 'wrangler', 'node_modules', 'esbuild'));
  for (const caminho of caminhos) {
    try {
      return exigir(caminho);
    } catch {
      // não está neste caminho: tenta o próximo
    }
  }
  throw new Error('Não achei o esbuild do wrangler em: ' + caminhos.join(', ') + '. O wrangler está instalado (npm i -g wrangler)?');
}

/* ---------- Geração ---------- */

const ler = (caminho) => readFileSync(join(RAIZ, caminho), 'utf8');
const versao = (conteudo) => createHash('sha256').update(conteudo).digest('hex').slice(0, 8);

async function gerar(esbuild) {
  const saidas = new Map();
  const cssLegivel = ler('css/estilos.css');

  const cssCompleto = (await esbuild.transform(cssLegivel, { loader: 'css', minify: true, target: NAVEGADORES })).code;
  saidas.set('css/estilos.min.css', cssCompleto);

  // No HTML, url("../img/...") precisa virar url("img/..."), porque o endereço passa a ser o da página.
  const cssPrimeiraTelaLegivel = escreverRegras(regrasDaPrimeiraTela(lerRegras(cssLegivel))).replace(/url\((["']?)\.\.\//g, 'url($1');
  const cssPrimeiraTela = (await esbuild.transform(cssPrimeiraTelaLegivel, { loader: 'css', minify: true, target: NAVEGADORES })).code.trim();
  if (/<\/style/i.test(cssPrimeiraTela)) throw new Error('O CSS da primeira tela não pode ter "</style".');

  const minificar = async (caminho) => (await esbuild.transform(ler(caminho), { loader: 'js', format: 'esm', minify: true, target: NAVEGADORES })).code;
  const sol3d = await minificar('js/sol3d.js');
  saidas.set('js/sol3d.min.js', sol3d);
  saidas.set('js/utm.min.js', await minificar('js/utm.js'));

  const empacotar = async (entrada, plugins = []) => {
    const resultado = await esbuild.build({
      entryPoints: [join(RAIZ, entrada)], bundle: true, format: 'esm', minify: true, target: NAVEGADORES, write: false, plugins,
    });
    return resultado.outputFiles[0].text;
  };
  saidas.set('js/site.min.js', await empacotar('js/site.js'));
  const sol3dSeparado = {
    name: 'sol3d-separado',
    setup(build) {
      build.onResolve({ filter: /^\.\/sol3d\.js$/ }, () => ({ path: './sol3d.min.js?v=' + versao(sol3d), external: true }));
    },
  };
  saidas.set('js/efeitos.min.js', await empacotar('js/efeitos.js', [sol3dSeparado]));

  const comVersoes = (html) => html.replace(
    /(["'])(\/?)((?:css|js)\/[\w.-]+\.min\.(?:css|js))(?:\?v=[0-9a-f]+)?\1/g,
    (trecho, aspas, barra, arquivo) => {
      if (!saidas.has(arquivo)) throw new Error('O HTML aponta para ' + arquivo + ', que este script não gera.');
      return aspas + barra + arquivo + '?v=' + versao(saidas.get(arquivo)) + aspas;
    },
  );

  const index = ler('index.html');
  const inicio = index.indexOf(MARCADOR_INICIO);
  const fim = index.indexOf(MARCADOR_FIM);
  if (inicio === -1 || fim < inicio) throw new Error('O index.html precisa dos marcadores ' + MARCADOR_INICIO + ' e ' + MARCADOR_FIM + '.');
  const indexComCss = index.slice(0, inicio + MARCADOR_INICIO.length) + '<style>' + cssPrimeiraTela + '</style>' + index.slice(fim);
  saidas.set('index.html', comVersoes(indexComCss));
  saidas.set('404.html', comVersoes(ler('404.html')));

  return { saidas, tamanhoDaPrimeiraTela: Buffer.byteLength(cssPrimeiraTela) };
}

const { saidas, tamanhoDaPrimeiraTela } = await gerar(carregarEsbuild());
const desatualizados = [...saidas].filter(([caminho, conteudo]) => {
  try {
    return ler(caminho) !== conteudo;
  } catch {
    return true; // arquivo ainda não existe
  }
});

if (SO_CONFERIR) {
  if (desatualizados.length) {
    console.error('Desatualizado: ' + desatualizados.map(([caminho]) => caminho).join(', ') + '. Rode node site/ferramentas/compactar.mjs.');
    process.exit(1);
  }
  console.log('Tudo em dia.');
} else {
  desatualizados.forEach(([caminho, conteudo]) => writeFileSync(join(RAIZ, caminho), conteudo));
  saidas.forEach((conteudo, caminho) => console.log(caminho.padEnd(20) + String(Buffer.byteLength(conteudo)).padStart(7) + ' bytes'));
  console.log('CSS da primeira tela embutido: ' + tamanhoDaPrimeiraTela + ' bytes. Atualizados: ' + (desatualizados.length || 'nenhum') + '.');
}
