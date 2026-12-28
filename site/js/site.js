// Interface do site: menu, grade de horários, agendamento da aula grátis pelo WhatsApp,
// botão flutuante do WhatsApp e UTMs de campanha nos links de conversão.
import {
  ABAS_DA_GRADE,
  DIAS,
  MODALIDADES,
  TAMANHO_MAXIMO_DO_NOME,
  abaPorId,
  cortarPorCaractere,
  diaPorId,
  limparIdade,
  linkDoWhatsApp,
  mensagemDeOutroHorario,
  MENSAGENS,
  prepararAgendamento,
  proximoNaLista,
  resumoDaEscolha,
  turmasDaAba,
  turmasDaModalidade,
} from './agenda.js';
import { anexarUtms, aplicarUtmsNosLinks, lerUtms } from './utm.js';

// UTMs do endereço da página: valem para os links do HTML e para os que o agendamento monta a cada toque.
const utmsDaPagina = lerUtms(window.location.search);
const comUtms = (link) => anexarUtms(link, utmsDaPagina);

const estado = {
  abaDaGrade: 'jjAdulto',
  diaDaGrade: 'seg',
  modalidadeDaAgenda: null,
  turmaDaAgenda: null,
  nome: '',
  crianca: '',
  idade: '',
  mostrarAviso: false,
};

const pegar = (id) => {
  const elemento = document.getElementById(id);
  if (!elemento) throw new Error('Elemento #' + id + ' não está na página.');
  return elemento;
};

function criar(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto) elemento.textContent = texto;
  return elemento;
}

function icone(nome) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'dc-icone');
  svg.setAttribute('aria-hidden', 'true');
  const uso = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  uso.setAttribute('href', '#i-' + nome);
  svg.appendChild(uso);
  return svg;
}

function movimentoReduzido() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* ---------- Menu ---------- */

function montarMenu() {
  const botao = document.querySelector('.site-menu__abrir');
  const painel = pegar('menu-painel');
  const definirAberto = (aberto) => {
    botao.setAttribute('aria-expanded', String(aberto));
    botao.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    painel.hidden = !aberto;
  };
  botao.addEventListener('click', () => definirAberto(painel.hidden));
  painel.addEventListener('click', (evento) => {
    if (evento.target.closest('a')) definirAberto(false);
  });
  document.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape' || painel.hidden) return;
    definirAberto(false);
    botao.focus();
  });
}

/* ---------- Grade de horários ---------- */

const grade = {
  abas: pegar('grade-abas'),
  painel: pegar('painel-grade'),
  titulo: pegar('grade-titulo'),
  dias: pegar('grade-dias'),
  turmasDoDia: pegar('turmas-do-dia'),
  turmas: pegar('grade-turmas'),
  mensalidade: pegar('grade-mensalidade'),
  recorrencia: pegar('grade-recorrencia'),
  complemento: pegar('grade-complemento'),
  outroHorario: pegar('grade-outro-horario'),
  chaveRenderizada: '',
};

function diasComAula(abaId) {
  const turmas = turmasDaAba(abaId);
  return DIAS.filter((dia) => turmas.some((turma) => turma.dia === dia.id)).map((dia) => dia.id);
}

function escolherAbaDaGrade(abaId) {
  const dias = diasComAula(abaId);
  estado.abaDaGrade = abaId;
  if (!dias.includes(estado.diaDaGrade)) estado.diaDaGrade = dias[0];
  renderizar();
}

function criarBotaoDeTurmaDaGrade(turma) {
  const botao = criar('button', 'grade-turma');
  botao.type = 'button';
  botao.dataset.turma = turma.id;
  // O nome acessível começa pelo texto escondido e segue com o texto visível, na mesma ordem.
  botao.appendChild(criar('span', 'dc-sr', 'Agendar aula grátis: ' + MODALIDADES[turma.modalidade].nome + ', '
    + diaPorId(turma.dia).nome + ' às '));
  botao.appendChild(criar('span', 'grade-turma__hora', turma.hora));
  if (turma.modalidade === 'feminino') botao.appendChild(criar('span', 'dc-etiqueta', 'Feminino'));
  if (turma.detalhe) botao.appendChild(criar('span', 'grade-turma__detalhe', turma.detalhe));
  const acao = criar('span', 'grade-turma__acao', 'Agendar');
  acao.appendChild(icone('seta'));
  botao.appendChild(acao);
  botao.addEventListener('click', () => agendarPelaGrade(turma));
  const item = criar('li');
  item.appendChild(botao);
  return item;
}

// O nome acessível começa pelo texto visível e segue com o resto do nome, escondido: "Seg" + "unda-feira".
// Assim o leitor de tela lê "Segunda-feira" e o comando de voz "Seg" também encontra o botão.
function criarRotuloDoDia(classe, textoVisivel, nomeCompleto) {
  const rotulo = criar('span', classe, textoVisivel);
  const resto = nomeCompleto.slice(textoVisivel.length);
  if (resto) rotulo.appendChild(criar('span', 'grade__dia-resto', resto));
  return rotulo;
}

function montarDiasDaGrade() {
  DIAS.forEach((dia) => {
    // No computador aparece o nome (Segunda...), no celular a sigla (Seg...); a outra fica com display: none.
    const botao = criar('button', 'grade__dia');
    const rotulosCompletamONome = dia.nome.startsWith(dia.aba) && dia.nome.startsWith(dia.sigla);
    if (rotulosCompletamONome) {
      botao.appendChild(criarRotuloDoDia('grade__dia-nome', dia.aba, dia.nome));
      botao.appendChild(criarRotuloDoDia('grade__dia-sigla', dia.sigla, dia.nome));
    } else {
      botao.appendChild(criar('span', 'grade__dia-nome', dia.aba));
      botao.appendChild(criar('span', 'grade__dia-sigla', dia.sigla));
      botao.setAttribute('aria-label', dia.nome);
    }
    botao.type = 'button';
    botao.id = 'dia-' + dia.id;
    botao.dataset.dia = dia.id;
    botao.setAttribute('role', 'tab');
    botao.setAttribute('aria-controls', 'turmas-do-dia');
    botao.addEventListener('click', () => {
      estado.diaDaGrade = dia.id;
      renderizar();
    });
    grade.dias.appendChild(botao);
  });
}

function renderizarGrade() {
  const aba = abaPorId(estado.abaDaGrade);
  const dias = diasComAula(aba.id);

  grade.abas.querySelectorAll('[data-aba]').forEach((botao) => {
    const selecionada = botao.dataset.aba === aba.id;
    botao.setAttribute('aria-selected', String(selecionada));
    botao.tabIndex = selecionada ? 0 : -1;
  });
  grade.painel.setAttribute('aria-labelledby', 'aba-' + aba.id);
  grade.titulo.textContent = aba.titulo;
  grade.mensalidade.textContent = aba.mensalidade;
  grade.recorrencia.textContent = aba.recorrencia;
  grade.complemento.textContent = aba.complemento;
  grade.outroHorario.href = comUtms(linkDoWhatsApp(mensagemDeOutroHorario(aba.id)));

  grade.dias.querySelectorAll('[data-dia]').forEach((botao) => {
    const selecionado = botao.dataset.dia === estado.diaDaGrade;
    botao.disabled = !dias.includes(botao.dataset.dia);
    botao.setAttribute('aria-selected', String(selecionado));
    botao.tabIndex = selecionado ? 0 : -1;
  });
  grade.turmasDoDia.setAttribute('aria-label', diaPorId(estado.diaDaGrade).nome);

  const chave = aba.id + '|' + estado.diaDaGrade;
  if (chave !== grade.chaveRenderizada) {
    const turmasDoDia = turmasDaAba(aba.id).filter((turma) => turma.dia === estado.diaDaGrade);
    grade.turmas.replaceChildren(...turmasDoDia.map(criarBotaoDeTurmaDaGrade));
    grade.chaveRenderizada = chave;
  }
  grade.turmas.querySelectorAll('[data-turma]').forEach((botao) => {
    botao.classList.toggle('grade-turma--escolhida', botao.dataset.turma === estado.turmaDaAgenda);
  });
}

function montarTecladoDaGrade() {
  grade.abas.addEventListener('click', (evento) => {
    const botao = evento.target.closest('[data-aba]');
    if (botao) escolherAbaDaGrade(botao.dataset.aba);
  });
  grade.abas.addEventListener('keydown', (evento) => {
    const proxima = proximoNaLista(ABAS_DA_GRADE.map((aba) => aba.id), estado.abaDaGrade, evento.key);
    if (!proxima) return;
    evento.preventDefault();
    escolherAbaDaGrade(proxima);
    pegar('aba-' + proxima).focus();
  });
  grade.dias.addEventListener('keydown', (evento) => {
    const proximo = proximoNaLista(diasComAula(estado.abaDaGrade), estado.diaDaGrade, evento.key);
    if (!proximo) return;
    evento.preventDefault();
    estado.diaDaGrade = proximo;
    renderizar();
    pegar('dia-' + proximo).focus();
  });
}

/* ---------- Agendamento ---------- */

const agenda = {
  contador: pegar('agenda-contador'),
  modalidades: pegar('agenda-modalidades'),
  passo2: pegar('aula-passo-2'),
  passo3: pegar('aula-passo-3'),
  dias: pegar('agenda-dias'),
  outroHorario: pegar('agenda-outro-horario'),
  perguntaAdulto: pegar('agenda-pergunta-adulto'),
  perguntaInfantil: pegar('agenda-pergunta-infantil'),
  resumo: pegar('agenda-resumo'),
  camposAdulto: pegar('agenda-campos-adulto'),
  camposInfantil: pegar('agenda-campos-infantil'),
  campoNome: pegar('campo-nome'),
  campoCrianca: pegar('campo-crianca'),
  campoIdade: pegar('campo-idade'),
  campoResponsavel: pegar('campo-responsavel'),
  aviso: pegar('agenda-aviso'),
  enviar: pegar('agenda-enviar'),
  modalidadeRenderizada: undefined,
};

function escolherModalidadeDaAgenda(modalidadeId) {
  if (!MODALIDADES[modalidadeId]) throw new Error('Modalidade desconhecida: ' + modalidadeId);
  estado.modalidadeDaAgenda = modalidadeId;
  estado.turmaDaAgenda = null;
  estado.mostrarAviso = false;
  renderizar();
}

function escolherTurmaDaAgenda(turmaId) {
  estado.turmaDaAgenda = turmaId;
  estado.mostrarAviso = false;
  renderizar();
}

function campoDoPrimeiroNome() {
  return estado.modalidadeDaAgenda === 'infantil' ? agenda.campoCrianca : agenda.campoNome;
}

function agendarPelaGrade(turma) {
  estado.modalidadeDaAgenda = turma.modalidade;
  estado.turmaDaAgenda = turma.id;
  estado.mostrarAviso = false;
  renderizar();
  agenda.passo3.scrollIntoView({ behavior: movimentoReduzido() ? 'auto' : 'smooth', block: 'center' });
  campoDoPrimeiroNome().focus({ preventScroll: true });
}

function criarGrupoDoDia(dia, turmas) {
  const grupo = criar('div', 'aula__dia');
  grupo.appendChild(criar('p', 'aula__dia-nome', dia.nome));
  const horarios = criar('div', 'aula__horarios');
  turmas.forEach((turma) => {
    const botao = criar('button', 'aula__horario');
    botao.type = 'button';
    botao.dataset.turma = turma.id;
    botao.appendChild(criar('span', 'dc-sr', dia.nome + ' às '));
    botao.appendChild(criar('span', 'aula__horario-hora', turma.hora));
    if (turma.detalhe) botao.appendChild(criar('span', 'aula__horario-detalhe', turma.detalhe));
    botao.addEventListener('click', () => escolherTurmaDaAgenda(turma.id));
    horarios.appendChild(botao);
  });
  grupo.appendChild(horarios);
  return grupo;
}

function renderizarHorariosDaAgenda() {
  if (agenda.modalidadeRenderizada === estado.modalidadeDaAgenda) return;
  agenda.modalidadeRenderizada = estado.modalidadeDaAgenda;
  if (!estado.modalidadeDaAgenda) {
    agenda.dias.replaceChildren();
    return;
  }
  const turmas = turmasDaModalidade(estado.modalidadeDaAgenda);
  const grupos = DIAS
    .map((dia) => ({ dia, turmas: turmas.filter((turma) => turma.dia === dia.id) }))
    .filter((grupo) => grupo.turmas.length > 0)
    .map((grupo) => criarGrupoDoDia(grupo.dia, grupo.turmas));
  agenda.dias.replaceChildren(...grupos);
}

function agendamentoAtual() {
  return prepararAgendamento({
    modalidadeId: estado.modalidadeDaAgenda,
    turmaId: estado.turmaDaAgenda,
    nome: estado.nome,
    crianca: estado.crianca,
    idade: estado.idade,
  });
}

function renderizarAgenda() {
  const pedido = agendamentoAtual();
  const temModalidade = Boolean(estado.modalidadeDaAgenda);
  const temTurma = Boolean(pedido.turma);

  agenda.contador.textContent = '0' + (!temModalidade ? 1 : !temTurma ? 2 : 3);
  agenda.modalidades.querySelectorAll('[data-modalidade]').forEach((botao) => {
    botao.setAttribute('aria-pressed', String(botao.dataset.modalidade === estado.modalidadeDaAgenda));
  });

  agenda.passo2.classList.toggle('aula__passo--espera', !temModalidade);
  agenda.dias.hidden = !temModalidade;
  agenda.outroHorario.hidden = !temModalidade;
  agenda.outroHorario.href = comUtms(linkDoWhatsApp(temModalidade ? mensagemDeOutroHorario(estado.modalidadeDaAgenda) : MENSAGENS.topo));
  renderizarHorariosDaAgenda();
  agenda.dias.querySelectorAll('[data-turma]').forEach((botao) => {
    botao.setAttribute('aria-pressed', String(botao.dataset.turma === estado.turmaDaAgenda));
  });

  agenda.passo3.classList.toggle('aula__passo--espera', !temTurma);
  agenda.perguntaAdulto.hidden = pedido.ehInfantil;
  agenda.perguntaInfantil.hidden = !pedido.ehInfantil;
  agenda.camposAdulto.hidden = pedido.ehInfantil;
  agenda.camposInfantil.hidden = !pedido.ehInfantil;
  agenda.resumo.hidden = !temTurma;
  agenda.resumo.textContent = temTurma ? resumoDaEscolha(pedido.turma) : '';
  [agenda.campoNome, agenda.campoCrianca, agenda.campoIdade, agenda.campoResponsavel].forEach((campo) => {
    campo.disabled = !temTurma;
  });

  const mostrarAviso = estado.mostrarAviso && !pedido.pronto;
  agenda.aviso.hidden = !mostrarAviso;
  agenda.aviso.textContent = mostrarAviso ? pedido.aviso : '';

  agenda.enviar.setAttribute('aria-disabled', String(!pedido.pronto));
  if (pedido.pronto) {
    agenda.enviar.href = comUtms(pedido.link);
    agenda.enviar.target = '_blank';
  } else {
    agenda.enviar.href = '#aula-passo-3';
    agenda.enviar.removeAttribute('target');
  }
}

function primeiroCampoVazio() {
  const campos = estado.modalidadeDaAgenda === 'infantil'
    ? [agenda.campoCrianca, agenda.campoResponsavel]
    : [agenda.campoNome];
  return campos.find((campo) => !campo.value.trim()) || null;
}

function montarAgenda() {
  agenda.modalidades.addEventListener('click', (evento) => {
    const botao = evento.target.closest('[data-modalidade]');
    if (botao) escolherModalidadeDaAgenda(botao.dataset.modalidade);
  });
  document.querySelectorAll('[data-agendar]').forEach((link) => {
    link.addEventListener('click', () => escolherModalidadeDaAgenda(link.dataset.agendar));
  });

  // "Seu nome" (adulto) e "Seu nome (responsável)" (infantil) guardam o mesmo nome.
  const aoDigitarNome = (evento) => {
    estado.nome = cortarPorCaractere(evento.target.value, TAMANHO_MAXIMO_DO_NOME);
    const outro = evento.target === agenda.campoNome ? agenda.campoResponsavel : agenda.campoNome;
    outro.value = estado.nome;
    estado.mostrarAviso = false;
    renderizar();
  };
  agenda.campoNome.addEventListener('input', aoDigitarNome);
  agenda.campoResponsavel.addEventListener('input', aoDigitarNome);
  agenda.campoCrianca.addEventListener('input', (evento) => {
    estado.crianca = cortarPorCaractere(evento.target.value, TAMANHO_MAXIMO_DO_NOME);
    estado.mostrarAviso = false;
    renderizar();
  });
  agenda.campoIdade.addEventListener('input', (evento) => {
    const idade = limparIdade(evento.target.value);
    if (evento.target.value !== idade) evento.target.value = idade;
    estado.idade = idade;
    renderizar();
  });

  agenda.enviar.addEventListener('click', (evento) => {
    const pedido = agendamentoAtual();
    if (pedido.pronto) return;
    evento.preventDefault();
    if (!pedido.turma) return;
    estado.mostrarAviso = true;
    renderizar();
    const vazio = primeiroCampoVazio();
    if (vazio) vazio.focus();
  });
}

function renderizar() {
  renderizarGrade();
  renderizarAgenda();
}

/* ---------- Botão flutuante do WhatsApp ---------- */

// No celular o botão some onde cobriria o que importa e já há um WhatsApp à mão: no hero (o cabeçalho tem o botão),
// no painel de agendamento (tem o "Enviar pelo WhatsApp") e no rodapé. A classe só tem efeito abaixo de 900px (css).
function montarWhatsFlutuante() {
  const botao = document.querySelector('.site-whats-flutuante');
  if (!botao) return;
  if (!('IntersectionObserver' in window)) {
    botao.classList.remove('is-escondido');
    return;
  }
  const zonasNaTela = new Set();
  const alturaDoCabecalho = document.querySelector('.site-menu')?.offsetHeight ?? 0;
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) zonasNaTela.add(entrada.target);
      else zonasNaTela.delete(entrada.target);
    });
    botao.classList.toggle('is-escondido', zonasNaTela.size > 0);
  }, { rootMargin: -alturaDoCabecalho + 'px 0px 0px 0px' }); // a faixa de cima fica sob o cabeçalho fixo
  document.querySelectorAll('.hero, .aula__card, .site-rodape').forEach((zona) => observador.observe(zona));
}

montarMenu();
montarDiasDaGrade();
montarTecladoDaGrade();
montarAgenda();
montarWhatsFlutuante();
aplicarUtmsNosLinks(document, utmsDaPagina);
renderizar();
