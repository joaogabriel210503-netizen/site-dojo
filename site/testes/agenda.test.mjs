// Testes das regras da agenda e dos links de WhatsApp. Rodar com: node --test site/testes/*.test.mjs
// Esta pasta não precisa ir para a publicação do site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  MENSAGENS,
  TURMAS,
  limparNome,
  linkDoWhatsApp,
  mensagemDeAgendamento,
  mensagemDeOutroHorario,
  prepararAgendamento,
  proximoNaLista,
  resumoDaEscolha,
  turmaPorId,
  turmasDaAba,
} from '../js/agenda.js';

const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const textoDoLink = (link) => decodeURIComponent(new URL(link).searchParams.get('text') ?? '');

test('cada botão fixo de WhatsApp leva a mensagem da tabela do copy.md', () => {
  const botoes = [...html.matchAll(/href="([^"]+)" data-whats="([^"]+)"/g)];
  assert.ok(botoes.length >= 14, 'esperava ao menos 14 botões com data-whats, achei ' + botoes.length);
  botoes.forEach(([, link, chave]) => {
    assert.ok(MENSAGENS[chave], 'data-whats sem mensagem: ' + chave);
    assert.equal(link, linkDoWhatsApp(MENSAGENS[chave]), 'link errado no botão ' + chave);
  });
  const chavesUsadas = new Set(botoes.map(([, , chave]) => chave));
  Object.keys(MENSAGENS).forEach((chave) => assert.ok(chavesUsadas.has(chave), 'mensagem sem botão: ' + chave));
});

test('todo link wa.me da página vai para o número da Dojô', () => {
  const links = [...html.matchAll(/https:\/\/wa\.me\/(\d+)/g)].map(([, numero]) => numero);
  assert.ok(links.length > 0);
  links.forEach((numero) => assert.equal(numero, '5575998635860'));
});

test('agendamento adulto monta a mensagem com modalidade, dia por extenso e horário', () => {
  const turma = turmaPorId('muay-sex-0800');
  assert.equal(
    mensagemDeAgendamento(turma, { nome: 'Ana' }),
    'Olá! Meu nome é Ana. Quero agendar uma aula grátis de Muay Thai na sexta-feira às 08:00.',
  );
  assert.equal(
    mensagemDeAgendamento(turmaPorId('jjAdulto-sab-1000'), { nome: 'Rui' }),
    'Olá! Meu nome é Rui. Quero agendar uma aula grátis de Jiu-Jitsu Adulto no sábado às 10:00.',
  );
});

test('agendamento do treino feminino usa a frase própria', () => {
  assert.equal(
    mensagemDeAgendamento(turmaPorId('feminino-qua-1730'), { nome: 'Bia' }),
    'Olá! Meu nome é Bia. Quero agendar uma aula grátis no treino feminino de Jiu-Jitsu na quarta-feira às 17:30.',
  );
});

test('agendamento infantil leva responsável, criança, idade opcional e turma', () => {
  const turma = turmaPorId('infantil-seg-1530');
  assert.equal(
    mensagemDeAgendamento(turma, { nome: 'Carla', crianca: 'Léo', idade: '5' }),
    'Olá! Sou Carla, responsável por Léo, 5 anos. Quero agendar uma aula grátis de Jiu-Jitsu Infantil (turma mirim) na segunda-feira às 15:30.',
  );
  assert.equal(
    mensagemDeAgendamento(turma, { nome: 'Carla', crianca: 'Léo', idade: '' }),
    'Olá! Sou Carla, responsável por Léo. Quero agendar uma aula grátis de Jiu-Jitsu Infantil (turma mirim) na segunda-feira às 15:30.',
  );
  assert.match(mensagemDeAgendamento(turma, { nome: 'C', crianca: 'L', idade: '1' }), /, 1 ano\./);
});

test('só fica pronto para enviar com turma da modalidade escolhida e nomes preenchidos', () => {
  const base = { modalidadeId: 'muay', turmaId: 'muay-sex-0800', nome: 'Ana', crianca: '', idade: '' };
  const pronto = prepararAgendamento(base);
  assert.equal(pronto.pronto, true);
  assert.equal(textoDoLink(pronto.link), 'Olá! Meu nome é Ana. Quero agendar uma aula grátis de Muay Thai na sexta-feira às 08:00.');

  assert.equal(prepararAgendamento({ ...base, nome: '   ' }).pronto, false);
  assert.equal(prepararAgendamento({ ...base, nome: '   ' }).aviso, 'Preencha seu nome.');
  assert.equal(prepararAgendamento({ ...base, turmaId: null }).turma, null);
  assert.equal(prepararAgendamento({ ...base, modalidadeId: 'nogi' }).pronto, false, 'turma de outra modalidade não vale');

  const infantil = { modalidadeId: 'infantil', turmaId: 'infantil-ter-0900', nome: 'Carla', crianca: '', idade: '' };
  assert.equal(prepararAgendamento(infantil).pronto, false);
  assert.equal(prepararAgendamento(infantil).aviso, 'Preencha o nome da criança e o seu nome.');
  assert.equal(prepararAgendamento({ ...infantil, crianca: 'Léo', idade: '7a' }).pronto, true);
  assert.match(textoDoLink(prepararAgendamento({ ...infantil, crianca: 'Léo', idade: '7a' }).link), /Léo, 7 anos\. .*\(turma matinal\) na terça-feira às 09:00\.$/);
});

test('o texto digitado é limpo antes de ir para a mensagem', () => {
  assert.equal(limparNome('  Ana \n\t Maria  '), 'Ana Maria');
  assert.equal(limparNome('x'.repeat(80)).length, 60);
  assert.equal(limparNome(undefined), '');
  const link = prepararAgendamento({ modalidadeId: 'muay', turmaId: 'muay-sex-0800', nome: 'Ana & Cia?#', crianca: '', idade: '' }).link;
  assert.ok(!link.includes('&Cia') && !link.includes('#'), 'caracteres especiais precisam ir codificados');
  assert.match(textoDoLink(link), /Meu nome é Ana & Cia\?#\./);
});

test('o corte do nome conta caracteres e não parte emoji ao meio', () => {
  const comEmojiNoLimite = 'a'.repeat(59) + '😀😀';
  assert.equal(limparNome(comEmojiNoLimite), 'a'.repeat(59) + '😀', 'fica o emoji inteiro do 60º caractere');
  assert.doesNotThrow(() => encodeURIComponent(limparNome(comEmojiNoLimite)));
  assert.equal(limparNome('Ana \ud83d'), 'Ana', 'metade solta de emoji é descartada');
  const pedido = prepararAgendamento({ modalidadeId: 'muay', turmaId: 'muay-sex-0800', nome: comEmojiNoLimite, crianca: '', idade: '' });
  assert.match(textoDoLink(pedido.link), /a😀\. Quero agendar/);
});

test('"Nenhum desses horários serve" fala da modalidade certa', () => {
  assert.equal(mensagemDeOutroHorario('jjAdulto'), 'Olá! Quero fazer uma aula grátis de Jiu-Jitsu Adulto, mas preciso de outro horário.');
  assert.equal(mensagemDeOutroHorario('feminino'), 'Olá! Quero fazer uma aula grátis de treino feminino de Jiu-Jitsu, mas preciso de outro horário.');
  assert.throws(() => mensagemDeOutroHorario('kickboxing'), /Modalidade desconhecida/);
});

test('grade de horários: turmas ordenadas por dia e hora e treino feminino na aba do adulto', () => {
  assert.equal(TURMAS.length, 49, "13 de Jiu-Jitsu Adulto e feminino, 8 infantis, 5 de No-Gi, 11 de Muay Thai e 12 de Funcional");
  const ordem = { seg: 0, ter: 1, qua: 2, qui: 3, sex: 4, sab: 5 };
  for (let i = 1; i < TURMAS.length; i += 1) {
    const antes = TURMAS[i - 1];
    const depois = TURMAS[i];
    assert.ok(ordem[antes.dia] < ordem[depois.dia] || (antes.dia === depois.dia && antes.hora <= depois.hora));
  }
  const segundaAdulto = turmasDaAba('jjAdulto').filter((turma) => turma.dia === 'seg').map((turma) => turma.hora + ' ' + turma.modalidade);
  assert.deepEqual(segundaAdulto, ['06:00 jjAdulto', '17:30 feminino', '19:30 jjAdulto']);
  assert.equal(resumoDaEscolha(turmaPorId('infantil-qua-1830')), 'Jiu-Jitsu Infantil · Quarta-feira · 18:30 · Infantil · 7 a 12 anos');
});

test('teclado nas abas anda com as setas e dá a volta', () => {
  const ids = ['a', 'b', 'c'];
  assert.equal(proximoNaLista(ids, 'c', 'ArrowRight'), 'a');
  assert.equal(proximoNaLista(ids, 'a', 'ArrowLeft'), 'c');
  assert.equal(proximoNaLista(ids, 'b', 'Home'), 'a');
  assert.equal(proximoNaLista(ids, 'b', 'End'), 'c');
  assert.equal(proximoNaLista(ids, 'b', 'Enter'), null);
});
