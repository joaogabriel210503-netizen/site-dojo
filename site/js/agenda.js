// Regras da agenda da Dojô Cardoso: turmas, valores e as mensagens de WhatsApp de cada botão.
// Sem DOM: o mesmo arquivo roda no navegador e nos testes (node --test).

export const NUMERO_DO_WHATSAPP = '5575998635860';
export const TAMANHO_MAXIMO_DO_NOME = 60;

// Mensagem fixa de cada botão (tabela "Botões de WhatsApp" do copy.md e do canvas aprovado).
export const MENSAGENS = Object.freeze({
  topo: 'Olá! Vim pelo site da Dojô Cardoso e quero saber mais sobre as aulas.',
  jjAdulto: 'Olá! Tenho interesse na aula de Jiu-Jitsu Adulto.',
  feminino: 'Olá! Tenho interesse na aula do treino feminino de Jiu-Jitsu.',
  infantil: 'Olá! Tenho interesse na aula de Jiu-Jitsu Infantil.',
  nogi: 'Olá! Tenho interesse na aula de No-Gi (sem kimono).',
  muay: 'Olá! Tenho interesse na aula de Muay Thai.',
  funcional: 'Olá! Tenho interesse na aula de Preparação Física / Funcional.',
  combo2: 'Olá! Quero montar um combo de 2 modalidades na Dojô.',
  combo3: 'Olá! Quero montar um combo de 3 modalidades na Dojô.',
  gympass: 'Olá! Tenho Gympass (Wellhub) e quero agendar uma aula na Dojô.',
  totalpass: 'Olá! Tenho TotalPass e quero agendar uma aula na Dojô.',
  duvida: 'Olá! Li as perguntas frequentes e ainda tenho uma dúvida sobre a Dojô.',
  professor: 'Olá! Vim pelo site da Dojô e quero falar com o professor.',
  rodape: 'Olá! Vi o contato no site da Dojô Cardoso e quero falar com vocês.',
});

export const DIAS = Object.freeze([
  { id: 'seg', aba: 'Segunda', sigla: 'Seg', nome: 'Segunda-feira', comPreposicao: 'na segunda-feira' },
  { id: 'ter', aba: 'Terça', sigla: 'Ter', nome: 'Terça-feira', comPreposicao: 'na terça-feira' },
  { id: 'qua', aba: 'Quarta', sigla: 'Qua', nome: 'Quarta-feira', comPreposicao: 'na quarta-feira' },
  { id: 'qui', aba: 'Quinta', sigla: 'Qui', nome: 'Quinta-feira', comPreposicao: 'na quinta-feira' },
  { id: 'sex', aba: 'Sexta', sigla: 'Sex', nome: 'Sexta-feira', comPreposicao: 'na sexta-feira' },
  { id: 'sab', aba: 'Sábado', sigla: 'Sáb', nome: 'Sábado', comPreposicao: 'no sábado' },
]);

export const MODALIDADES = Object.freeze({
  jjAdulto: { nome: 'Jiu-Jitsu Adulto Masculino', naMensagem: 'Jiu-Jitsu Adulto', aba: 'jjAdulto' },
  feminino: { nome: 'Jiu-Jitsu Adulto Feminino', naMensagem: 'treino feminino de Jiu-Jitsu', aba: 'jjAdulto' },
  infantil: { nome: 'Jiu-Jitsu Infantil', naMensagem: 'Jiu-Jitsu Infantil', aba: 'infantil' },
  nogi: { nome: 'No-Gi', naMensagem: 'No-Gi (sem kimono)', aba: 'nogi' },
  muay: { nome: 'Muay Thai', naMensagem: 'Muay Thai', aba: 'muay' },
  funcional: { nome: 'Preparação Física / Funcional', naMensagem: 'Preparação Física / Funcional', aba: 'funcional' },
});

export const ABAS_DA_GRADE = Object.freeze([
  { id: 'jjAdulto', rotulo: 'Jiu-Jitsu Adulto', titulo: 'Jiu-Jitsu Adulto', mensalidade: 'R$ 200,00', recorrencia: 'R$ 180,00', complemento: ' na recorrência do cartão de crédito.' },
  { id: 'infantil', rotulo: 'Jiu-Jitsu Infantil', titulo: 'Jiu-Jitsu Infantil', mensalidade: 'R$ 220,00', recorrencia: 'R$ 200,00', complemento: ' na recorrência do cartão de crédito.' },
  { id: 'nogi', rotulo: 'No-Gi', titulo: 'No-Gi (sem kimono)', mensalidade: 'R$ 160,00', recorrencia: 'R$ 140,00', complemento: ' na recorrência.' },
  { id: 'muay', rotulo: 'Muay Thai', titulo: 'Muay Thai', mensalidade: 'R$ 180,00', recorrencia: 'R$ 160,00', complemento: ' na recorrência.' },
  { id: 'funcional', rotulo: 'Funcional', titulo: 'Preparação Física / Funcional', mensalidade: 'R$ 160,00', recorrencia: 'R$ 140,00', complemento: ' na recorrência.' },
]);

const ORDEM_DO_DIA = { seg: 0, ter: 1, qua: 2, qui: 3, sex: 4, sab: 5 };

function turmasEm(modalidade, dias, horarios) {
  return dias.flatMap((dia) => horarios.map((horario) => Object.freeze({
    id: modalidade + '-' + dia + '-' + horario.hora.replace(':', ''),
    modalidade,
    dia,
    hora: horario.hora,
    detalhe: horario.detalhe || '',
    turma: horario.turma || '',
  })));
}

export const TURMAS = Object.freeze([].concat(
  turmasEm('jjAdulto', ['seg', 'qua', 'sex'], [{ hora: '06:00', detalhe: 'Prof. Pirata' }]),
  turmasEm('feminino', ['seg', 'qua'], [{ hora: '17:30', detalhe: 'Sensei Paloma' }]),
  turmasEm('jjAdulto', ['seg', 'qua'], [{ hora: '19:30', detalhe: 'Prof. Pedro' }]),
  turmasEm('jjAdulto', ['ter', 'qui', 'sab'], [{ hora: '10:00', detalhe: 'Sensei Paloma' }]),
  turmasEm('jjAdulto', ['ter', 'qui'], [{ hora: '16:00', detalhe: 'Prof. Pedro' }]),
  turmasEm('jjAdulto', ['sex'], [{ hora: '18:30', detalhe: 'Prof. Pedro' }]),
  turmasEm('infantil', ['ter', 'qui'], [{ hora: '09:00', detalhe: 'Matinal · 4 a 12 anos · 09:00 às 10:00', turma: 'turma matinal' }]),
  turmasEm('infantil', ['seg', 'qua'], [
    { hora: '15:30', detalhe: 'Mirim · 4 a 6 anos', turma: 'turma mirim' },
    { hora: '16:30', detalhe: 'Infantil · 7 a 12 anos', turma: 'turma infantil' },
    { hora: '18:30', detalhe: 'Infantil · 7 a 12 anos', turma: 'turma infantil' },
  ]),
  turmasEm('nogi', ['seg', 'qua'], [{ hora: '16:00' }]),
  turmasEm('nogi', ['ter', 'qui'], [{ hora: '20:00' }]),
  turmasEm('nogi', ['sex'], [{ hora: '06:00' }]),
  turmasEm('muay', ['seg', 'qua', 'sex'], [{ hora: '07:00' }, { hora: '08:00' }, { hora: '17:30' }]),
  turmasEm('muay', ['ter', 'qui'], [{ hora: '19:00' }]),
  turmasEm('funcional', ['seg', 'qua'], [{ hora: '16:30' }, { hora: '18:30' }]),
  turmasEm('funcional', ['ter', 'qui'], [{ hora: '06:00' }, { hora: '07:00' }, { hora: '17:30' }, { hora: '19:00' }]),
).sort((a, b) => (ORDEM_DO_DIA[a.dia] - ORDEM_DO_DIA[b.dia]) || a.hora.localeCompare(b.hora)));

export function linkDoWhatsApp(mensagem) {
  return 'https://wa.me/' + NUMERO_DO_WHATSAPP + '?text=' + encodeURIComponent(mensagem);
}

export function diaPorId(id) {
  const dia = DIAS.find((item) => item.id === id);
  if (!dia) throw new Error('Dia da semana desconhecido: ' + id);
  return dia;
}

export function turmaPorId(id) {
  return TURMAS.find((turma) => turma.id === id) || null;
}

export function abaPorId(id) {
  const aba = ABAS_DA_GRADE.find((item) => item.id === id);
  if (!aba) throw new Error('Aba da grade desconhecida: ' + id);
  return aba;
}

export function turmasDaAba(abaId) {
  return TURMAS.filter((turma) => MODALIDADES[turma.modalidade].aba === abaId);
}

export function turmasDaModalidade(modalidadeId) {
  return TURMAS.filter((turma) => turma.modalidade === modalidadeId);
}

// Corta no limite contando caracteres (pontos de código), não unidades UTF-16: assim um emoji não é partido ao meio.
// Metade de emoji que já tenha chegado sozinha é descartada, porque encodeURIComponent lança URIError com ela.
export function cortarPorCaractere(texto, limite) {
  return Array.from(String(texto ?? ''))
    .filter((caractere) => caractere.length > 1 || caractere < '\ud800' || caractere > '\udfff')
    .slice(0, limite)
    .join('');
}

// O que a pessoa digita vai para a mensagem: tira caracteres de controle, junta espaços e limita o tamanho.
export function limparNome(texto) {
  const limpo = String(texto ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cortarPorCaractere(limpo, TAMANHO_MAXIMO_DO_NOME).trim();
}

export function limparIdade(texto) {
  return String(texto ?? '').replace(/\D/g, '').slice(0, 2);
}

export function mensagemDeAgendamento(turma, pessoa) {
  const quando = diaPorId(turma.dia).comPreposicao + ' às ' + turma.hora + '.';
  if (turma.modalidade === 'infantil') {
    const idade = pessoa.idade ? ', ' + pessoa.idade + (pessoa.idade === '1' ? ' ano' : ' anos') : '';
    return 'Olá! Sou ' + pessoa.nome + ', responsável por ' + pessoa.crianca + idade
      + '. Quero agendar uma aula grátis de Jiu-Jitsu Infantil (' + turma.turma + ') ' + quando;
  }
  if (turma.modalidade === 'feminino') {
    return 'Olá! Meu nome é ' + pessoa.nome + '. Quero agendar uma aula grátis no treino feminino de Jiu-Jitsu ' + quando;
  }
  return 'Olá! Meu nome é ' + pessoa.nome + '. Quero agendar uma aula grátis de '
    + MODALIDADES[turma.modalidade].naMensagem + ' ' + quando;
}

export function mensagemDeOutroHorario(modalidadeId) {
  const modalidade = MODALIDADES[modalidadeId];
  if (!modalidade) throw new Error('Modalidade desconhecida: ' + modalidadeId);
  return 'Olá! Quero fazer uma aula grátis de ' + modalidade.naMensagem + ', mas preciso de outro horário.';
}

// Decide se o agendamento pode ir para o WhatsApp e monta o link com a mensagem.
// Adulto precisa do nome; infantil precisa do nome da criança e do responsável (a idade é opcional).
export function prepararAgendamento({ modalidadeId, turmaId, nome, crianca, idade }) {
  const turma = turmaPorId(turmaId);
  const turmaValida = turma && turma.modalidade === modalidadeId ? turma : null;
  const ehInfantil = modalidadeId === 'infantil';
  const pessoa = { nome: limparNome(nome), crianca: limparNome(crianca), idade: limparIdade(idade) };
  const nomesPreenchidos = ehInfantil ? Boolean(pessoa.nome && pessoa.crianca) : Boolean(pessoa.nome);
  const pronto = Boolean(turmaValida && nomesPreenchidos);
  return {
    turma: turmaValida,
    ehInfantil,
    pronto,
    aviso: ehInfantil ? 'Preencha o nome da criança e o seu nome.' : 'Preencha seu nome.',
    link: pronto ? linkDoWhatsApp(mensagemDeAgendamento(turmaValida, pessoa)) : null,
  };
}

export function resumoDaEscolha(turma) {
  const partes = [MODALIDADES[turma.modalidade].nome, diaPorId(turma.dia).nome, turma.hora];
  if (turma.modalidade === 'infantil') partes.push(turma.detalhe);
  return partes.join(' · ');
}

// Navegação por teclado nas abas (setas, Home e End), com volta ao começo.
export function proximoNaLista(ids, atual, tecla) {
  const posicao = ids.indexOf(atual);
  if (tecla === 'ArrowRight') return ids[(posicao + 1) % ids.length];
  if (tecla === 'ArrowLeft') return ids[(posicao - 1 + ids.length) % ids.length];
  if (tecla === 'Home') return ids[0];
  if (tecla === 'End') return ids[ids.length - 1];
  return null;
}
