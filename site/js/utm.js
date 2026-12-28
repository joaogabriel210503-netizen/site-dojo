// Campanhas: lê os parâmetros utm_* do endereço da página e os leva para os links de conversão
// (todo link wa.me e os links marcados com data-utm: avaliar no Google, mapa e Instagram).
// Sem utm no endereço, nenhum link muda. Funções puras, sem DOM, a não ser aplicarUtmsNosLinks.

export const PARAMETROS_UTM = Object.freeze(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id']);
export const TAMANHO_MAXIMO_DO_VALOR = 60;

const LINK_DO_WHATSAPP = /^https:\/\/(wa\.me|api\.whatsapp\.com)\//;
const SELETOR_DOS_LINKS_DE_CONVERSAO = 'a[href^="https://wa.me/"], a[data-utm]';

// O valor vem de qualquer link compartilhado, então só passam letras, números, espaço e . _ - +,
// com no máximo 60 caracteres (contados por ponto de código, para não partir emoji).
export function limparValorUtm(valor) {
  const limpo = String(valor ?? '')
    .replace(/[^\p{L}\p{N} ._+-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(limpo).slice(0, TAMANHO_MAXIMO_DO_VALOR).join('').trim();
}

// Recebe location.search (com ou sem "?") e devolve só os utm_* preenchidos, já limpos.
export function lerUtms(busca) {
  const parametros = new URLSearchParams(busca);
  const utms = {};
  PARAMETROS_UTM.forEach((nome) => {
    const valor = limparValorUtm(parametros.get(nome));
    if (valor) utms[nome] = valor;
  });
  return utms;
}

// Decisão do cliente: com utm_source, a mensagem do WhatsApp termina dizendo a origem (e a campanha, se houver).
export function origemNaMensagem(utms) {
  if (!utms.utm_source) return '';
  const campanha = utms.utm_campaign ? ', campanha ' + utms.utm_campaign : '';
  return ' (via ' + utms.utm_source + campanha + ')';
}

function nomeDoParametro(par) {
  const nome = par.split('=')[0];
  try {
    return decodeURIComponent(nome);
  } catch {
    return nome; // nome mal codificado: compara como está escrito
  }
}

function anotarOrigemNoTexto(par, anotacao) {
  try {
    const texto = decodeURIComponent(par.slice('text='.length).replace(/\+/g, ' '));
    return 'text=' + encodeURIComponent(texto + anotacao);
  } catch {
    return par; // texto mal codificado: o link segue como veio, sem a anotação
  }
}

// Acrescenta os utm_* ao link. Mantém os parâmetros que o destino já tem, na mesma ordem e com a mesma
// codificação (o ?text= do wa.me inclusive), e nunca troca um utm_* que o destino já tenha.
// Rodar duas vezes no mesmo link não muda nada na segunda.
export function anexarUtms(link, utms) {
  const nomes = PARAMETROS_UTM.filter((nome) => utms[nome]);
  if (nomes.length === 0) return link;

  const posicaoDaAncora = link.indexOf('#');
  const semAncora = posicaoDaAncora === -1 ? link : link.slice(0, posicaoDaAncora);
  const ancora = posicaoDaAncora === -1 ? '' : link.slice(posicaoDaAncora);
  const posicaoDaBusca = semAncora.indexOf('?');
  const base = posicaoDaBusca === -1 ? semAncora : semAncora.slice(0, posicaoDaBusca);
  const busca = posicaoDaBusca === -1 ? '' : semAncora.slice(posicaoDaBusca + 1);

  const pares = busca ? busca.split('&') : [];
  const nomesNoDestino = new Set(pares.map(nomeDoParametro));
  const anotacao = LINK_DO_WHATSAPP.test(base) && !nomesNoDestino.has('utm_source') ? origemNaMensagem(utms) : '';
  const paresFinais = pares.map((par) => (anotacao && par.startsWith('text=') ? anotarOrigemNoTexto(par, anotacao) : par));
  nomes
    .filter((nome) => !nomesNoDestino.has(nome))
    .forEach((nome) => paresFinais.push(nome + '=' + encodeURIComponent(utms[nome])));

  return base + '?' + paresFinais.join('&') + ancora;
}

// Aplica nos links que já estão no HTML. Os que o agendamento monta depois passam por anexarUtms em js/site.js.
export function aplicarUtmsNosLinks(raiz, utms) {
  raiz.querySelectorAll(SELETOR_DOS_LINKS_DE_CONVERSAO).forEach((link) => {
    const atual = link.getAttribute('href');
    const comUtm = anexarUtms(atual, utms);
    if (comUtm !== atual) link.setAttribute('href', comUtm);
  });
}
