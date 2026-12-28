// Sol 3D do hero em CSS 3D: transforma o disco do sol numa moeda com espessura.
// A borda é um cilindro de facetas finas (cada uma vira uma camada pequena, leve para a placa de vídeo),
// sombreadas como se a luz viesse do alto à esquerda. O brilho sobre o logo acompanha a inclinação (js/efeitos.js).

const NUMERO_DE_FACETAS = 72;
const ESPESSURA_SOBRE_O_DIAMETRO = 0.05;
const ESPESSURA_MINIMA = 10;
const ANGULO_DA_LUZ = -45;
const COR_NA_SOMBRA = [70, 12, 9];
const COR_NA_LUZ = [236, 64, 50];

function corDaFaceta(anguloEmGraus) {
  const luz = 0.5 + 0.5 * Math.cos(((anguloEmGraus - ANGULO_DA_LUZ) * Math.PI) / 180);
  const mistura = Math.pow(luz, 1.3);
  const canal = (i) => Math.round(COR_NA_SOMBRA[i] + (COR_NA_LUZ[i] - COR_NA_SOMBRA[i]) * mistura);
  return 'rgb(' + canal(0) + ', ' + canal(1) + ', ' + canal(2) + ')';
}

function criarBorda() {
  const borda = document.createElement('div');
  borda.className = 'sol3d__borda';
  const facetas = [];
  for (let indice = 0; indice < NUMERO_DE_FACETAS; indice += 1) {
    const angulo = (360 / NUMERO_DE_FACETAS) * indice;
    const faceta = document.createElement('span');
    faceta.className = 'sol3d__faceta';
    faceta.style.setProperty('--faceta-cor', corDaFaceta(angulo));
    facetas.push({ elemento: faceta, angulo });
    borda.appendChild(faceta);
  }
  return { borda, facetas };
}

function posicionarFacetas(palco, sol, facetas) {
  const raio = sol.offsetWidth / 2;
  if (!raio) return;
  const espessura = Math.max(ESPESSURA_MINIMA, Math.round(raio * 2 * ESPESSURA_SOBRE_O_DIAMETRO));
  const larguraDaFaceta = 2 * raio * Math.tan(Math.PI / NUMERO_DE_FACETAS) + 1;
  palco.style.setProperty('--espessura', espessura + 'px');
  palco.style.setProperty('--faceta-largura', larguraDaFaceta.toFixed(2) + 'px');
  facetas.forEach(({ elemento, angulo }) => {
    elemento.style.transform = 'rotateZ(' + angulo + 'deg) translate3d(0, ' + (-raio).toFixed(2) + 'px, '
      + (-espessura / 2).toFixed(2) + 'px) rotateX(90deg)';
  });
}

export function montarSol3d(palco) {
  const flutua = palco.querySelector('.hero__sol-flutua');
  const sol = palco.querySelector('.hero__sol');
  const logo = palco.querySelector('.hero__logo');
  if (!flutua || !sol || !logo) throw new Error('Sol 3D: o hero não tem .hero__sol-flutua, .hero__sol e .hero__logo.');

  const { borda, facetas } = criarBorda();
  const brilho = document.createElement('span');
  brilho.className = 'sol3d__brilho';
  flutua.insertBefore(borda, sol);
  logo.after(brilho);

  posicionarFacetas(palco, sol, facetas);
  if ('ResizeObserver' in window) new ResizeObserver(() => posicionarFacetas(palco, sol, facetas)).observe(sol);
  palco.classList.add('is-3d');
}
