// Efeitos de movimento: entrada das seções, rolagem do sol e do contorno 柔術, inclinação do sol com o mouse
// e o sol 3D, que só carrega depois da página. Funciona em Chrome, Edge, Safari e Firefox.
// No celular (abaixo de 900px) e com prefers-reduced-motion nada disso liga: fica a versão estática.

const consultaDosEfeitos = window.matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)');
const ponteiroFino = window.matchMedia('(pointer: fine)');
const raiz = document.documentElement;

const hero = document.querySelector('.hero');
const palco = hero.querySelector('.hero__palco');
const contorno = hero.querySelector('.hero__contorno');
const solRolagem = hero.querySelector('.hero__sol-rolagem');
const solMouse = hero.querySelector('.hero__sol-mouse');
const palcoFinal = document.querySelector('.final__palco');

// Valores do canvas aprovado: em 820px de rolagem o contorno desce 574px e o sol desce 328px, gira e encolhe.
const DISTANCIA_DA_ROLAGEM = 820;
const DESCIDA_DO_CONTORNO = 574;
const DESCIDA_DO_SOL = 328;
const GIRO_DO_SOL = -28;
const TOMBO_DO_SOL = 20;
const GIRO_3D_DO_SOL = -36;
const ENCOLHIMENTO_DO_SOL = 0.14;
const INCLINACAO_MAXIMA = 8;

let ligado = false;
let quadroDaRolagem = 0;
let quadroDaInclinacao = 0;
let inclinacao = { x: 0, y: 0 };

/* ---------- Entrada das seções ---------- */

const observadorDeEntrada = 'IntersectionObserver' in window
  ? new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;
      entrada.target.classList.add('is-visivel');
      observadorDeEntrada.unobserve(entrada.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 })
  : null;

function observarEntradas() {
  document.querySelectorAll('.site-revela:not(.is-visivel)').forEach((elemento) => observadorDeEntrada.observe(elemento));
}

/* ---------- Rolagem: sol e contorno ---------- */

function aplicarRolagem() {
  quadroDaRolagem = 0;
  const progresso = Math.min(1, Math.max(0, window.scrollY / DISTANCIA_DA_ROLAGEM));
  contorno.style.transform = 'translate3d(0, ' + (DESCIDA_DO_CONTORNO * progresso).toFixed(1) + 'px, 0)';
  const giro3d = palco.classList.contains('is-3d') ? ' rotateY(' + (GIRO_3D_DO_SOL * progresso).toFixed(2) + 'deg)' : '';
  solRolagem.style.transform = 'translate3d(0, ' + (DESCIDA_DO_SOL * progresso).toFixed(1) + 'px, 0)'
    + ' rotateZ(' + (GIRO_DO_SOL * progresso).toFixed(2) + 'deg)'
    + ' rotateX(' + (TOMBO_DO_SOL * progresso).toFixed(2) + 'deg)'
    + giro3d
    + ' scale(' + (1 - ENCOLHIMENTO_DO_SOL * progresso).toFixed(3) + ')';
}

function aoRolar() {
  if (!quadroDaRolagem) quadroDaRolagem = window.requestAnimationFrame(aplicarRolagem);
}

/* ---------- Mouse: inclinação do sol (até 8°) e brilho ---------- */

function aplicarInclinacao() {
  quadroDaInclinacao = 0;
  solMouse.style.transform = 'rotateX(' + (-inclinacao.y * INCLINACAO_MAXIMA).toFixed(2) + 'deg) rotateY('
    + (inclinacao.x * INCLINACAO_MAXIMA).toFixed(2) + 'deg)';
  palco.style.setProperty('--luz-x', (34 - inclinacao.x * 16).toFixed(1) + '%');
  palco.style.setProperty('--luz-y', (28 - inclinacao.y * 16).toFixed(1) + '%');
}

function aoMoverNoHero(evento) {
  if (!ligado || !ponteiroFino.matches) return;
  const area = hero.getBoundingClientRect();
  inclinacao = {
    x: ((evento.clientX - area.left) / area.width) * 2 - 1,
    y: ((evento.clientY - area.top) / area.height) * 2 - 1,
  };
  if (!quadroDaInclinacao) quadroDaInclinacao = window.requestAnimationFrame(aplicarInclinacao);
}

function aoSairDoHero() {
  if (!ligado) return;
  inclinacao = { x: 0, y: 0 };
  aplicarInclinacao();
}

/* ---------- Pausa das animações fora da tela ---------- */

const observadorDeTela = 'IntersectionObserver' in window
  ? new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => entrada.target.classList.toggle('is-pausado', !entrada.isIntersecting));
  })
  : null;

/* ---------- Sol 3D, carregado só depois da página ---------- */

function carregarSol3d() {
  if (!ligado || palco.classList.contains('is-3d')) return;
  import('./sol3d.js')
    .then(({ montarSol3d }) => {
      montarSol3d(palco);
      aplicarRolagem();
    })
    .catch((erro) => console.error('O sol 3D não carregou; fica a imagem estática.', erro));
}

function depoisDoCarregamento(acao) {
  const quandoOcioso = () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(acao, { timeout: 2500 });
    else window.setTimeout(acao, 400);
  };
  if (document.readyState === 'complete') quandoOcioso();
  else window.addEventListener('load', quandoOcioso, { once: true });
}

/* ---------- Liga e desliga conforme a tela e a preferência de movimento ---------- */

function ligar() {
  if (ligado) return;
  ligado = true;
  raiz.classList.add('efeitos');
  observarEntradas();
  window.addEventListener('scroll', aoRolar, { passive: true });
  aplicarRolagem();
  depoisDoCarregamento(carregarSol3d);
}

function desligar() {
  if (!ligado) return;
  ligado = false;
  raiz.classList.remove('efeitos');
  window.removeEventListener('scroll', aoRolar);
  [contorno, solRolagem, solMouse].forEach((elemento) => { elemento.style.transform = ''; });
  inclinacao = { x: 0, y: 0 };
}

function aoMudarPreferencia() {
  if (consultaDosEfeitos.matches) ligar();
  else desligar();
}

if (!observadorDeEntrada) {
  raiz.classList.remove('efeitos');
} else {
  hero.addEventListener('pointermove', aoMoverNoHero, { passive: true });
  hero.addEventListener('pointerleave', aoSairDoHero);
  observadorDeTela.observe(palco);
  if (palcoFinal) observadorDeTela.observe(palcoFinal);
  consultaDosEfeitos.addEventListener('change', aoMudarPreferencia);
  aoMudarPreferencia();
}
