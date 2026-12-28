// Testes do utilitário de UTMs (js/utm.js). Rodar com: node --test site/testes/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MENSAGENS, linkDoWhatsApp, prepararAgendamento } from '../js/agenda.js';
import { anexarUtms, lerUtms, limparValorUtm, origemNaMensagem } from '../js/utm.js';

const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const textoDoLink = (link) => new URL(link).searchParams.get('text');
const parametro = (link, nome) => new URL(link).searchParams.get(nome);
const LINK_GERAL = linkDoWhatsApp(MENSAGENS.topo);
const MAPA = 'https://www.google.com/maps/search/?api=1&query=Doj%C3%B4%20Cardoso%2C%20R.%20Jovina%20da%20Paix%C3%A3o%2C%20191';

test('lê só os seis utm_* da URL e ignora o resto', () => {
  assert.deepEqual(
    lerUtms('?utm_source=instagram&utm_medium=bio&utm_campaign=teste&utm_content=link&utm_term=jiu&utm_id=42&fbclid=abc&outro=1'),
    { utm_source: 'instagram', utm_medium: 'bio', utm_campaign: 'teste', utm_content: 'link', utm_term: 'jiu', utm_id: '42' },
  );
  assert.deepEqual(lerUtms('utm_source=google'), { utm_source: 'google' }, 'aceita a busca sem o "?"');
  assert.deepEqual(lerUtms(''), {});
  assert.deepEqual(lerUtms('?utm_source=&utm_campaign=%20%20'), {}, 'valor vazio não conta');
});

test('o valor da UTM é limpo antes de ir para o link e para a mensagem', () => {
  assert.equal(limparValorUtm('  black-friday_2026  '), 'black-friday_2026');
  assert.equal(limparValorUtm('Promoção de Verão'), 'Promoção de Verão');
  assert.equal(limparValorUtm('a<script>b'), 'a script b');
  assert.equal(limparValorUtm('linha\nnova'), 'linha nova');
  assert.equal(limparValorUtm('x'.repeat(80)).length, 60);
  assert.equal(limparValorUtm(null), '');
  assert.deepEqual(lerUtms('?utm_source=%3Cb%3Einsta%3C%2Fb%3E'), { utm_source: 'b insta b' });
});

test('sem UTM na URL, o link fica exatamente igual', () => {
  assert.equal(anexarUtms(LINK_GERAL, {}), LINK_GERAL);
  assert.equal(anexarUtms(MAPA, lerUtms('?fbclid=abc')), MAPA);
});

test('anexa as UTMs no fim e preserva os parâmetros e a codificação que o destino já tem', () => {
  const utms = lerUtms('?utm_medium=bio&utm_campaign=teste');
  const mapa = anexarUtms(MAPA, utms);
  assert.equal(mapa, MAPA + '&utm_medium=bio&utm_campaign=teste');
  assert.equal(anexarUtms('https://www.instagram.com/dojocardoso/', utms), 'https://www.instagram.com/dojocardoso/?utm_medium=bio&utm_campaign=teste');
  assert.equal(anexarUtms('https://exemplo.com/p#secao', utms), 'https://exemplo.com/p?utm_medium=bio&utm_campaign=teste#secao');
  assert.equal(anexarUtms('https://exemplo.com/?utm_campaign=do-destino', utms), 'https://exemplo.com/?utm_campaign=do-destino&utm_medium=bio', 'não troca utm do destino');
  assert.equal(
    anexarUtms(LINK_GERAL, utms),
    LINK_GERAL + '&utm_medium=bio&utm_campaign=teste',
    'sem utm_source o ?text= não muda nem um caractere',
  );
});

test('com utm_source, a mensagem do WhatsApp termina com a origem e a campanha', () => {
  assert.equal(origemNaMensagem({ utm_source: 'instagram' }), ' (via instagram)');
  assert.equal(origemNaMensagem({ utm_source: 'instagram', utm_campaign: 'teste' }), ' (via instagram, campanha teste)');
  assert.equal(origemNaMensagem({ utm_campaign: 'teste' }), '');

  const link = anexarUtms(LINK_GERAL, lerUtms('?utm_source=instagram&utm_campaign=teste'));
  assert.equal(textoDoLink(link), MENSAGENS.topo + ' (via instagram, campanha teste)');
  assert.equal(parametro(link, 'utm_source'), 'instagram');
  assert.equal(parametro(link, 'utm_campaign'), 'teste');
  assert.ok(link.startsWith('https://wa.me/5575998635860?text=Ol%C3%A1!%20Vim%20pelo%20site'), 'mesma codificação do link original');

  const soOrigem = anexarUtms(LINK_GERAL, { utm_source: 'google' });
  assert.equal(textoDoLink(soOrigem), MENSAGENS.topo + ' (via google)');
});

test('o link montado pelo agendamento também leva a origem, sem perder o nome digitado', () => {
  const pedido = prepararAgendamento({ modalidadeId: 'muay', turmaId: 'muay-sex-0800', nome: 'Ana & Cia?#', crianca: '', idade: '' });
  const link = anexarUtms(pedido.link, lerUtms('?utm_source=instagram&utm_campaign=teste'));
  assert.equal(
    textoDoLink(link),
    'Olá! Meu nome é Ana & Cia?#. Quero agendar uma aula grátis de Muay Thai na sexta-feira às 08:00. (via instagram, campanha teste)',
  );
  assert.ok(!link.includes('#'), 'o # do nome continua codificado');
});

test('aplicar duas vezes não repete a origem nem as UTMs', () => {
  const utms = lerUtms('?utm_source=instagram&utm_campaign=teste');
  const umaVez = anexarUtms(LINK_GERAL, utms);
  assert.equal(anexarUtms(umaVez, utms), umaVez);
  const mapa = anexarUtms(MAPA, utms);
  assert.equal(anexarUtms(mapa, utms), mapa);
});

test('a origem só vai para a mensagem em link do WhatsApp', () => {
  const link = anexarUtms('https://www.instagram.com/dojocardoso/?text=oi', { utm_source: 'google' });
  assert.equal(link, 'https://www.instagram.com/dojocardoso/?text=oi&utm_source=google');
});

test('um ?text= mal codificado segue como veio, sem lançar erro', () => {
  const quebrado = 'https://wa.me/5575998635860?text=Ol%E0%A4%A';
  assert.equal(anexarUtms(quebrado, { utm_source: 'x' }), quebrado + '&utm_source=x');
});

test('os links de conversão do HTML são os que o utilitário alcança', () => {
  const whatsapp = [...html.matchAll(/href="(https:\/\/wa\.me\/[^"]+)"/g)];
  assert.equal(whatsapp.length, 18, 'esperava 18 links wa.me no HTML');
  const marcados = [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]* data-utm[ >]/g)].map(([, link]) => link);
  assert.deepEqual(marcados, [
    'https://www.google.com/maps?cid=15379071920921922178',
    'https://www.google.com/maps/search/?api=1&amp;query=Doj%C3%B4%20Cardoso%2C%20R.%20Jovina%20da%20Paix%C3%A3o%2C%20191%20-%20Parque%20Get%C3%BAlio%20Vargas%2C%20Feira%20de%20Santana%20-%20BA%2C%2044076-666',
    'https://www.instagram.com/dojocardoso/',
  ]);
});
