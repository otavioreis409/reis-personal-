// Catálogo inicial de modelos de referência. Revise e adapte cada ficha ao aluno.
window.CATALOGO_TREINOS_PRONTOS = [
  {
    id:'full-body-iniciante-a', nome:'Corpo todo A · início', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Corpo todo', equipamentos:'Academia', diaSemana:'Segunda-feira',
    resumo:'Sessão simples para começar, trabalhando os principais grupos musculares.',
    exercicios:[
      ['Leg Press 45º','Pernas',3,'8-12'],['Supino Reto com Halteres','Peitoral',3,'8-12'],['Puxada Alta na Polia (Frente)','Costas',3,'8-12'],['Mesa Flexora','Pernas',2,'10-15'],['Elevação Lateral com Halteres','Ombros',2,'10-15'],['Prancha','Abdômen',2,'20-40 s']
    ]
  },
  {
    id:'full-body-iniciante-b', nome:'Corpo todo B · início', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Corpo todo', equipamentos:'Academia', diaSemana:'Quinta-feira',
    resumo:'Alternativa para revezar com o modelo A em dias separados.',
    exercicios:[
      ['Agachamento Goblet','Pernas',3,'8-12'],['Supino Inclinado com Halteres','Peitoral',3,'8-12'],['Remada Baixa na Polia','Costas',3,'8-12'],['Elevação Pélvica na Máquina','Glúteos',3,'10-15'],['Desenvolvimento com Halteres','Ombros',2,'8-12'],['Dead bug','Abdômen',2,'8-12']
    ]
  },
  {
    id:'casa-corpo-todo-a', nome:'Corpo todo em casa A', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Corpo todo', equipamentos:'Casa · peso corporal/elástico', diaSemana:'Segunda-feira',
    resumo:'Alternativa com movimentos simples e pouco equipamento.',
    exercicios:[
      ['Agachamento com peso corporal','Pernas',3,'8-15'],['Flexão inclinada','Peitoral',3,'6-12'],['Remada com elástico','Costas',3,'10-15'],['Ponte de glúteos','Glúteos',3,'10-15'],['Elevação de panturrilha','Panturrilhas',2,'12-20'],['Bird dog','Abdômen',2,'8-12']
    ]
  },
  {
    id:'casa-corpo-todo-b', nome:'Corpo todo em casa B', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Corpo todo', equipamentos:'Casa · peso corporal/elástico', diaSemana:'Quinta-feira',
    resumo:'Segunda opção para alternar com o modelo A em dias separados.',
    exercicios:[
      ['Avanço para trás com peso corporal','Pernas',3,'8-12'],['Flexão na parede','Peitoral',3,'8-15'],['Puxada com elástico','Costas',3,'10-15'],['Elevação pélvica no solo','Glúteos',3,'10-15'],['Elevação lateral com elástico','Ombros',2,'10-15'],['Prancha','Abdômen',2,'20-40 s']
    ]
  },
  {
    id:'full-body-3x-a', nome:'Corpo todo A · 3 dias', objetivo:'Geral', nivel:'Iniciante', dias:3, grupo:'Corpo todo', equipamentos:'Academia', diaSemana:'Segunda-feira',
    resumo:'Ficha A para alternar com outras sessões de corpo todo durante a semana.',
    exercicios:[
      ['Agachamento Livre com Barra','Pernas',3,'6-10'],['Supino Reto com Barra','Peitoral',3,'6-10'],['Remada Curvada com Barra','Costas',3,'8-12'],['Stiff com Barra','Pernas',2,'8-12'],['Tríceps na Polia com Corda','Tríceps',2,'10-15'],['Rosca Martelo com Halteres','Bíceps',2,'10-15']
    ]
  },
  {
    id:'full-body-3x-b', nome:'Corpo todo B · 3 dias', objetivo:'Geral', nivel:'Iniciante', dias:3, grupo:'Corpo todo', equipamentos:'Academia', diaSemana:'Quarta-feira',
    resumo:'Ficha B com variações de empurrar, puxar e pernas.',
    exercicios:[
      ['Leg Press 45º','Pernas',3,'8-12'],['Supino Inclinado com Barra','Peitoral',3,'8-12'],['Puxada Alta na Polia (Frente)','Costas',3,'8-12'],['Mesa Flexora','Pernas',3,'10-15'],['Elevação Lateral com Halteres','Ombros',2,'10-15'],['Rosca Direta com Barra Reta','Bíceps',2,'10-15']
    ]
  },
  {
    id:'superior-a-4x', nome:'Superior A · divisão 4 dias', objetivo:'Hipertrofia', nivel:'Intermediário', dias:4, grupo:'Superior', equipamentos:'Academia', diaSemana:'Segunda-feira',
    resumo:'Primeira sessão de membros superiores para alternar com Inferior A.',
    exercicios:[
      ['Supino Reto com Barra','Peitoral',3,'6-10'],['Remada Curvada com Barra','Costas',3,'6-10'],['Supino Inclinado com Halteres','Peitoral',3,'8-12'],['Puxada Alta na Polia (Frente)','Costas',3,'8-12'],['Elevação Lateral com Halteres','Ombros',3,'10-15'],['Tríceps na Polia com Corda','Tríceps',2,'10-15'],['Rosca Direta com Barra Reta','Bíceps',2,'10-15']
    ]
  },
  {
    id:'inferior-a-4x', nome:'Inferior A · divisão 4 dias', objetivo:'Hipertrofia', nivel:'Intermediário', dias:4, grupo:'Inferior', equipamentos:'Academia', diaSemana:'Terça-feira',
    resumo:'Sessão de membros inferiores com ênfase em movimentos básicos.',
    exercicios:[
      ['Agachamento Livre com Barra','Pernas',3,'6-10'],['Stiff com Barra','Pernas',3,'8-12'],['Leg Press 45º','Pernas',3,'10-15'],['Mesa Flexora','Pernas',3,'10-15'],['Elevação Pélvica na Máquina','Glúteos',3,'8-12'],['Panturrilha em Pé','Panturrilhas',3,'10-15']
    ]
  },
  {
    id:'superior-b-4x', nome:'Superior B · divisão 4 dias', objetivo:'Hipertrofia', nivel:'Intermediário', dias:4, grupo:'Superior', equipamentos:'Academia', diaSemana:'Quinta-feira',
    resumo:'Segunda sessão de membros superiores com outros ângulos e acessórios.',
    exercicios:[
      ['Desenvolvimento com Halteres','Ombros',3,'6-10'],['Puxada Alta na Polia (Frente)','Costas',3,'8-12'],['Supino Inclinado com Barra','Peitoral',3,'8-12'],['Remada Baixa na Polia','Costas',3,'8-12'],['Crucifixo na Polia (Crossover)','Peitoral',2,'10-15'],['Tríceps Testa com Barra W','Tríceps',2,'10-15'],['Rosca Martelo com Halteres','Bíceps',2,'10-15']
    ]
  },
  {
    id:'inferior-b-4x', nome:'Inferior B · divisão 4 dias', objetivo:'Hipertrofia', nivel:'Intermediário', dias:4, grupo:'Inferior', equipamentos:'Academia', diaSemana:'Sábado',
    resumo:'Segunda sessão de pernas, com variações para quadril e joelho.',
    exercicios:[
      ['Levantamento Terra Tradicional','Pernas',3,'5-8'],['Búlgaro com Halteres','Pernas',3,'8-12'],['Cadeira Extensora','Pernas',3,'10-15'],['Mesa Flexora','Pernas',3,'10-15'],['Elevação Pélvica na Máquina','Glúteos',3,'8-12'],['Panturrilha Sentado','Panturrilhas',3,'10-15']
    ]
  },
  {
    id:'empurrar-3x', nome:'Empurrar · divisão 3 dias', objetivo:'Hipertrofia', nivel:'Intermediário', dias:3, grupo:'Peito, ombros e tríceps', equipamentos:'Academia', diaSemana:'Segunda-feira',
    resumo:'Sessão de empurrar para uma divisão com puxar e pernas.',
    exercicios:[
      ['Supino Reto com Barra','Peitoral',3,'6-10'],['Supino Inclinado com Halteres','Peitoral',3,'8-12'],['Desenvolvimento com Halteres','Ombros',3,'8-12'],['Elevação Lateral com Halteres','Ombros',3,'10-15'],['Tríceps Testa com Barra W','Tríceps',2,'8-12'],['Tríceps na Polia com Corda','Tríceps',2,'10-15']
    ]
  },
  {
    id:'puxar-3x', nome:'Puxar · divisão 3 dias', objetivo:'Hipertrofia', nivel:'Intermediário', dias:3, grupo:'Costas e braços', equipamentos:'Academia', diaSemana:'Quarta-feira',
    resumo:'Sessão de puxar para uma divisão com empurrar e pernas.',
    exercicios:[
      ['Puxada Alta na Polia (Frente)','Costas',3,'6-10'],['Remada Curvada com Barra','Costas',3,'8-12'],['Remada Baixa na Polia','Costas',3,'8-12'],['Crucifixo Invertido na Polia','Ombros',2,'10-15'],['Rosca Direta com Barra Reta','Bíceps',3,'8-12'],['Rosca Martelo com Halteres','Bíceps',2,'10-15']
    ]
  },
  {
    id:'pernas-3x', nome:'Pernas · divisão 3 dias', objetivo:'Hipertrofia', nivel:'Intermediário', dias:3, grupo:'Pernas e glúteos', equipamentos:'Academia', diaSemana:'Sexta-feira',
    resumo:'Sessão de pernas para uma divisão com empurrar e puxar.',
    exercicios:[
      ['Agachamento Livre com Barra','Pernas',3,'6-10'],['Leg Press 45º','Pernas',3,'8-12'],['Stiff com Barra','Pernas',3,'8-12'],['Cadeira Extensora','Pernas',2,'10-15'],['Mesa Flexora','Pernas',2,'10-15'],['Elevação Pélvica na Máquina','Glúteos',3,'8-12']
    ]
  },
  {
    id:'forca-inicial', nome:'Força básica · corpo todo', objetivo:'Força', nivel:'Intermediário', dias:3, grupo:'Corpo todo', equipamentos:'Academia', diaSemana:'Segunda-feira',
    resumo:'Modelo com movimentos compostos e faixas de repetição menores. Ajuste técnica e carga individualmente.',
    exercicios:[
      ['Agachamento Livre com Barra','Pernas',3,'4-6'],['Supino Reto com Barra','Peitoral',3,'4-6'],['Remada Curvada com Barra','Costas',3,'5-8'],['Levantamento Terra Tradicional','Pernas',2,'3-5'],['Desenvolvimento com Halteres','Ombros',2,'6-8'],['Prancha','Abdômen',3,'20-40 s']
    ]
  },
  {
    id:'maquinas-corpo-todo-a', nome:'Corpo todo A · máquinas', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Corpo todo', equipamentos:'Academia', diaSemana:'Segunda-feira',
    resumo:'Sessão introdutória com exercícios guiados de membros superiores e inferiores.',
    exercicios:[
      ['Agachamento Hack','Pernas',3,'8-12'],['Supino Inclinado na Máquina de Alavanca','Peitoral',3,'8-12'],['Remada Sentada no Pulley','Costas',3,'8-12'],['Cadeira Flexora','Pernas',2,'10-15'],['Desenvolvimento Militar Máquina','Ombros',2,'8-12'],['Máquina de Abdominal','Abdômen',2,'10-15']
    ]
  },
  {
    id:'maquinas-corpo-todo-b', nome:'Corpo todo B · máquinas', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Corpo todo', equipamentos:'Academia', diaSemana:'Quinta-feira',
    resumo:'Segunda sessão de corpo todo para alternar com o modelo A.',
    exercicios:[
      ['Leg Press','Pernas',3,'8-12'],['Supino Reto com Barra - Pegada Média','Peitoral',3,'8-12'],['Puxada no Pulley com Barra V','Costas',3,'8-12'],['Elevação Pélvica com Barra','Glúteos',3,'10-15'],['Elevação Lateral com Halteres','Ombros',2,'10-15'],['Tríceps Pulley com Corda','Tríceps',2,'10-15']
    ]
  },
  {
    id:'superior-iniciante-a', nome:'Superior A · início', objetivo:'Geral', nivel:'Iniciante', dias:3, grupo:'Peito e costas', equipamentos:'Academia', diaSemana:'Segunda-feira',
    resumo:'Sessão introdutória de empurrar e puxar para alternar com treino de pernas.',
    exercicios:[
      ['Supino Reto com Barra - Pegada Média','Peitoral',3,'8-12'],['Remada Sentada no Pulley','Costas',3,'8-12'],['Supino Inclinado com Halteres','Peitoral',2,'8-12'],['Barra Fixa Assistida com Banda','Costas',2,'6-10'],['Elevação Lateral com Halteres','Ombros',2,'10-15'],['Rosca Direta com Barra','Bíceps',2,'10-15']
    ]
  },
  {
    id:'superior-iniciante-b', nome:'Superior B · início', objetivo:'Geral', nivel:'Iniciante', dias:3, grupo:'Peito e costas', equipamentos:'Academia', diaSemana:'Quinta-feira',
    resumo:'Variações de supino e remada para revezar com a sessão A.',
    exercicios:[
      ['Supino Inclinado com Halteres','Peitoral',3,'8-12'],['Remada Unilateral com Halter','Costas',3,'8-12'],['Crucifixo com Halteres','Peitoral',2,'10-15'],['Face Pull','Ombros',2,'10-15'],['Desenvolvimento Militar com Barra','Ombros',2,'8-12'],['Tríceps Pulley','Tríceps',2,'10-15']
    ]
  },
  {
    id:'quadriceps-maquinas', nome:'Pernas A · ênfase anterior', objetivo:'Hipertrofia', nivel:'Intermediário', dias:4, grupo:'Quadríceps', equipamentos:'Academia', diaSemana:'Terça-feira',
    resumo:'Sessão de pernas com ênfase em movimentos dominantes de joelho.',
    exercicios:[
      ['Agachamento Hack','Pernas',3,'6-10'],['Leg Press','Pernas',3,'8-12'],['Agachamento Hack com Postura Fechada','Pernas',2,'8-12'],['Cadeira Flexora','Pernas',3,'10-15'],['Press de Panturrilha na Máquina de Leg Press','Panturrilhas',3,'10-15']
    ]
  },
  {
    id:'posterior-gluteo-maquinas', nome:'Pernas B · posterior e glúteos', objetivo:'Hipertrofia', nivel:'Intermediário', dias:4, grupo:'Posterior e glúteos', equipamentos:'Academia', diaSemana:'Sexta-feira',
    resumo:'Sessão com movimentos de extensão de quadril e flexão de joelho.',
    exercicios:[
      ['Levantamento Terra com Barra','Pernas',3,'5-8'],['Stiff-Leg com Base Larga','Pernas',3,'8-12'],['Elevação Pélvica com Barra','Glúteos',3,'8-12'],['Cadeira Flexora Sentada','Pernas',3,'10-15'],['Ponte de Glúteo Unilateral','Glúteos',2,'8-12'],['Elevação de Panturrilha Sentada','Panturrilhas',3,'10-15']
    ]
  },
  {
    id:'gluteos-base', nome:'Glúteos · base', objetivo:'Hipertrofia', nivel:'Iniciante', dias:3, grupo:'Glúteos e pernas', equipamentos:'Academia', diaSemana:'Quarta-feira',
    resumo:'Modelo inicial com movimentos de quadril e exercícios complementares.',
    exercicios:[
      ['Elevação Pélvica com Barra','Glúteos',3,'8-12'],['Agachamento Sumô com Halter','Pernas',3,'8-12'],['Ponte de Glúteo Unilateral','Glúteos',2,'8-12'],['Leg Press','Pernas',3,'10-15'],['Cadeira Flexora','Pernas',2,'10-15']
    ]
  },
  {
    id:'gluteos-elastico', nome:'Glúteos · elásticos', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Glúteos e pernas', equipamentos:'Casa · peso corporal/elástico', diaSemana:'Terça-feira',
    resumo:'Alternativa para casa com elástico e movimentos de quadril.',
    exercicios:[
      ['Agachamento com Elásticos','Pernas',3,'10-15'],['Elevação de Quadril com Banda','Glúteos',3,'10-15'],['Extensão de Quadril com Banda','Glúteos',3,'10-15'],['Ponte de Glúteo Unilateral','Glúteos',2,'8-12'],['Elevação de Panturrilha com Banda','Panturrilhas',2,'12-20']
    ]
  },
  {
    id:'peito-costas-a', nome:'Peito e costas A', objetivo:'Hipertrofia', nivel:'Intermediário', dias:4, grupo:'Peito e costas', equipamentos:'Academia', diaSemana:'Segunda-feira',
    resumo:'Sessão de tronco com alternância entre empurrar e puxar.',
    exercicios:[
      ['Supino Reto com Barra - Pegada Média','Peitoral',3,'6-10'],['Remada Curvada com Barra','Costas',3,'6-10'],['Supino Inclinado com Halteres','Peitoral',3,'8-12'],['Remada Sentada no Pulley','Costas',3,'8-12'],['Crucifixo com Halteres','Peitoral',2,'10-15'],['Face Pull','Ombros',2,'10-15']
    ]
  },
  {
    id:'peito-costas-b', nome:'Peito e costas B', objetivo:'Hipertrofia', nivel:'Intermediário', dias:4, grupo:'Peito e costas', equipamentos:'Academia', diaSemana:'Quinta-feira',
    resumo:'Segunda sessão de tronco com outros ângulos e equipamentos.',
    exercicios:[
      ['Supino Inclinado na Máquina de Alavanca','Peitoral',3,'8-12'],['Puxada no Pulley com Barra V','Costas',3,'8-12'],['Supino com Elásticos','Peitoral',2,'10-15'],['Remada Unilateral com Halter','Costas',3,'8-12'],['Crucifixo Invertido com Banda','Ombros',2,'10-15'],['Barra Fixa Assistida com Banda','Costas',2,'6-10']
    ]
  },
  {
    id:'ombros-bracos', nome:'Ombros e braços', objetivo:'Hipertrofia', nivel:'Intermediário', dias:4, grupo:'Ombros e braços', equipamentos:'Academia', diaSemana:'Sábado',
    resumo:'Sessão de acessórios para deltoides e braços.',
    exercicios:[
      ['Desenvolvimento Militar com Barra','Ombros',3,'6-10'],['Elevação Lateral com Halteres','Ombros',3,'10-15'],['Face Pull','Ombros',2,'10-15'],['Rosca Direta com Barra','Bíceps',3,'8-12'],['Rosca Martelo','Bíceps',2,'10-15'],['Tríceps Pulley com Corda','Tríceps',3,'10-15']
    ]
  },
  {
    id:'bracos-equilibrado', nome:'Braços · sessão equilibrada', objetivo:'Hipertrofia', nivel:'Iniciante', dias:3, grupo:'Bíceps e tríceps', equipamentos:'Academia', diaSemana:'Sexta-feira',
    resumo:'Sessão curta de braços para encaixar em uma divisão semanal ajustada.',
    exercicios:[
      ['Rosca Direta com Barra','Bíceps',3,'8-12'],['Tríceps Pulley','Tríceps',3,'8-12'],['Rosca Martelo','Bíceps',2,'10-15'],['Tríceps Pulley com Corda','Tríceps',2,'10-15'],['Elevação Lateral com Halteres','Ombros',2,'10-15']
    ]
  },
  {
    id:'core-estabilidade', nome:'Core · estabilidade', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Abdômen e core', equipamentos:'Casa · peso corporal/elástico', diaSemana:'Terça-feira',
    resumo:'Sessão complementar de estabilidade do tronco; ajuste a amplitude ao aluno.',
    exercicios:[
      ['Prancha','Abdômen',3,'20-40 s'],['Prancha Lateral','Abdômen',2,'15-30 s'],['Abdominal 3/4','Abdômen',2,'8-12'],['Elevação de Quadril (Ponte)','Glúteos',2,'10-15']
    ]
  },
  {
    id:'core-cabos', nome:'Core · cabos e solo', objetivo:'Geral', nivel:'Intermediário', dias:3, grupo:'Abdômen e core', equipamentos:'Academia', diaSemana:'Quinta-feira',
    resumo:'Variações de flexão e sustentação do tronco para usar como complemento.',
    exercicios:[
      ['Abdominal na Polia','Abdômen',3,'10-15'],['Prancha Lateral','Abdômen',3,'20-40 s'],['Prancha','Abdômen',3,'30-45 s'],['Máquina de Abdominal','Abdômen',2,'10-15']
    ]
  },
  {
    id:'casa-elastico-corpo-a', nome:'Corpo todo em casa · elástico A', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Corpo todo', equipamentos:'Casa · peso corporal/elástico', diaSemana:'Segunda-feira',
    resumo:'Sessão de corpo todo usando elásticos e movimentos de peso corporal.',
    exercicios:[
      ['Agachamento com Elásticos','Pernas',3,'8-12'],['Supino com Elásticos','Peitoral',3,'8-12'],['Barra Fixa Assistida com Banda','Costas',3,'6-10'],['Bom Dia com Banda','Pernas',2,'10-15'],['Elevação Lateral com Banda','Ombros',2,'10-15'],['Tríceps Skull Crusher com Banda','Tríceps',2,'10-15']
    ]
  },
  {
    id:'casa-elastico-corpo-b', nome:'Corpo todo em casa · elástico B', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Corpo todo', equipamentos:'Casa · peso corporal/elástico', diaSemana:'Quinta-feira',
    resumo:'Segunda opção para alternar com o modelo A em dias separados.',
    exercicios:[
      ['Agachamento na Caixa com Elásticos','Pernas',3,'8-12'],['Flexão Inclinada','Peitoral',3,'6-12'],['Crucifixo Invertido com Banda','Costas',3,'10-15'],['Levantamento Terra com Elásticos','Pernas',2,'8-12'],['Elevação de Quadril com Banda','Glúteos',3,'10-15'],['Rosca com Barra W em Pegada Fechada com Banda','Bíceps',2,'10-15']
    ]
  },
  {
    id:'forca-barra-a', nome:'Força A · agachamento e supino', objetivo:'Força', nivel:'Intermediário', dias:3, grupo:'Corpo todo', equipamentos:'Academia', diaSemana:'Segunda-feira',
    resumo:'Modelo de referência para revisar técnica e selecionar cargas apropriadas.',
    exercicios:[
      ['Agachamento Hack com Barra','Pernas',3,'4-6'],['Supino Reto com Barra - Pegada Média','Peitoral',3,'4-6'],['Remada Curvada com Barra','Costas',3,'5-8'],['Desenvolvimento Militar com Barra','Ombros',2,'6-8'],['Prancha','Abdômen',3,'20-40 s']
    ]
  },
  {
    id:'forca-barra-b', nome:'Força B · terra e puxada', objetivo:'Força', nivel:'Intermediário', dias:3, grupo:'Corpo todo', equipamentos:'Academia', diaSemana:'Quinta-feira',
    resumo:'Segunda sessão de força para alternar com o modelo A e adaptar individualmente.',
    exercicios:[
      ['Levantamento Terra com Barra','Pernas',3,'3-5'],['Supino Inclinado com Halteres','Peitoral',3,'6-8'],['Remada Curvada com Barra Longa e Dois Braços','Costas',3,'5-8'],['Leg Press','Pernas',2,'6-10'],['Face Pull','Ombros',2,'10-15']
    ]
  },
  {
    id:'inferior-elastico', nome:'Pernas em casa · elástico', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Pernas e glúteos', equipamentos:'Casa · peso corporal/elástico', diaSemana:'Quarta-feira',
    resumo:'Sessão de membros inferiores para espaços com equipamento simples.',
    exercicios:[
      ['Agachamento na Caixa com Elásticos','Pernas',3,'8-12'],['Levantamento Terra Sumô com Elásticos','Pernas',3,'8-12'],['Elevação de Quadril com Banda','Glúteos',3,'10-15'],['Flexão de Pernas Sentado com Banda','Pernas',2,'10-15'],['Elevação de Panturrilha com Banda','Panturrilhas',2,'12-20']
    ]
  },
  {
    id:'superior-casa-elastico', nome:'Superior em casa · elásticos', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Peito, costas e braços', equipamentos:'Casa · peso corporal/elástico', diaSemana:'Terça-feira',
    resumo:'Sessão de superiores com elásticos e movimentos de peso corporal.',
    exercicios:[
      ['Supino com Elásticos','Peitoral',3,'10-15'],['Barra Fixa Assistida com Banda','Costas',3,'6-10'],['Elevação Lateral com Banda','Ombros',2,'12-15'],['Crucifixo Invertido com Banda','Costas',2,'12-15'],['Rosca com Barra W em Pegada Fechada com Banda','Bíceps',2,'10-15'],['Tríceps Skull Crusher com Banda','Tríceps',2,'10-15']
    ]
  },
  {
    id:'peito-costas-maquinas', nome:'Peito e costas · máquinas', objetivo:'Hipertrofia', nivel:'Intermediário', dias:4, grupo:'Peito e costas', equipamentos:'Academia', diaSemana:'Quarta-feira',
    resumo:'Alternância entre empurrar e puxar com opções guiadas e cabos.',
    exercicios:[
      ['Supino Inclinado na Máquina de Alavanca','Peitoral',3,'8-12'],['Puxada no Pulley com Barra V','Costas',3,'8-12'],['Supino Reto com Barra - Pegada Média','Peitoral',3,'8-12'],['Remada Sentada no Pulley','Costas',3,'8-12'],['Crucifixo com Halteres','Peitoral',2,'12-15'],['Face Pull','Costas',2,'12-15']
    ]
  },
  {
    id:'bracos-completo', nome:'Braços · bíceps e tríceps', objetivo:'Hipertrofia', nivel:'Intermediário', dias:4, grupo:'Bíceps e tríceps', equipamentos:'Academia', diaSemana:'Sexta-feira',
    resumo:'Sessão complementar para os braços com exercícios de flexão e extensão do cotovelo.',
    exercicios:[
      ['Rosca Direta com Barra','Bíceps',3,'8-12'],['Tríceps Pulley','Tríceps',3,'10-15'],['Rosca Martelo','Bíceps',3,'10-12'],['Tríceps Pulley com Corda','Tríceps',3,'10-15'],['Rosca com Barra W em Pegada Fechada com Banda','Bíceps',2,'12-15']
    ]
  },
  {
    id:'gluteos-academia', nome:'Glúteos · academia', objetivo:'Hipertrofia', nivel:'Intermediário', dias:3, grupo:'Glúteos e pernas', equipamentos:'Academia', diaSemana:'Quarta-feira',
    resumo:'Ênfase em movimentos de extensão do quadril e exercícios de pernas de apoio.',
    exercicios:[
      ['Elevação Pélvica com Barra','Glúteos',4,'8-12'],['Agachamento Sumô com Halter','Glúteos',3,'8-12'],['Ponte de Glúteo Unilateral','Glúteos',3,'10-12'],['Leg Press','Pernas',3,'10-15'],['Cadeira Flexora','Pernas',2,'10-15']
    ]
  },
  {
    id:'core-e-abdomen', nome:'Abdômen e core · academia', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Abdômen e core', equipamentos:'Academia', diaSemana:'Terça-feira',
    resumo:'Complemento curto com flexão do tronco e exercícios de estabilidade.',
    exercicios:[
      ['Abdominal na Polia','Abdômen',3,'10-15'],['Máquina de Abdominal','Abdômen',3,'10-15'],['Prancha Lateral','Abdômen',3,'20-30 s'],['Prancha','Abdômen',3,'20-40 s']
    ]
  },
  {
    id:'inferior-casa-elastico-b', nome:'Pernas em casa · elástico B', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Pernas e glúteos', equipamentos:'Casa · peso corporal/elástico', diaSemana:'Sábado',
    resumo:'Segunda variação de membros inferiores para alternar com a sessão A.',
    exercicios:[
      ['Agachamento com Elásticos','Pernas',3,'10-15'],['Levantamento Terra Sumô com Elásticos','Pernas',3,'8-12'],['Elevação de Quadril com Banda','Glúteos',3,'10-15'],['Flexão de Pernas Sentado com Banda','Pernas',2,'10-15'],['Bom Dia com Banda','Pernas',2,'10-15'],['Elevação de Panturrilha com Banda','Panturrilhas',2,'12-20']
    ]
  },
  {
    id:'corpo-todo-intermediario-c', nome:'Corpo todo C · halteres e cabos', objetivo:'Geral', nivel:'Intermediário', dias:3, grupo:'Corpo todo', equipamentos:'Academia', diaSemana:'Sexta-feira',
    resumo:'Terceira opção de corpo todo, com variações de halteres e cabos para alternar na semana.',
    exercicios:[
      ['Agachamento com Halteres','Pernas',3,'8-12'],['Supino com Halteres e Pegada Neutra','Peitoral',3,'8-12'],['Remada Unilateral com Halter','Costas',3,'8-12'],['Cadeira Flexora Sentada','Pernas',2,'10-15'],['Desenvolvimento de Ombros com Halteres','Ombros',2,'8-12'],['Abdominal na Polia','Abdômen',2,'10-15']
    ]
  },
  {
    id:'corpo-todo-halteres-a', nome:'Corpo todo · halteres A', objetivo:'Hipertrofia', nivel:'Iniciante', dias:3, grupo:'Corpo todo', equipamentos:'Academia', diaSemana:'Segunda-feira',
    resumo:'Sessão de corpo todo com halteres e exercícios simples para ajustar a carga individualmente.',
    exercicios:[
      ['Agachamento com Halteres','Pernas',3,'8-12'],['Supino com Halteres','Peitoral',3,'8-12'],['Remada Curvada com Dois Halteres','Costas',3,'8-12'],['Elevação de Quadril','Glúteos',2,'10-15'],['Elevação Lateral com Halteres','Ombros',2,'10-15'],['Prancha','Abdômen',2,'20-40 s']
    ]
  },
  {
    id:'empurrar-halteres-b', nome:'Empurrar B · halteres', objetivo:'Hipertrofia', nivel:'Intermediário', dias:3, grupo:'Peito, ombros e tríceps', equipamentos:'Academia', diaSemana:'Quinta-feira',
    resumo:'Variação de peito, ombros e tríceps para alternar com uma sessão de puxar.',
    exercicios:[
      ['Supino com Halteres e Pegada Neutra','Peitoral',3,'8-12'],['Supino Inclinado com Halteres','Peitoral',3,'8-12'],['Desenvolvimento de Ombros com Halteres','Ombros',3,'8-12'],['Elevação Lateral com Halteres','Ombros',2,'12-15'],['Extensão de Tríceps Declinada com Halteres','Tríceps',3,'10-15']
    ]
  },
  {
    id:'puxar-pulley-b', nome:'Puxar B · cabos e halteres', objetivo:'Hipertrofia', nivel:'Intermediário', dias:3, grupo:'Costas e braços', equipamentos:'Academia', diaSemana:'Quarta-feira',
    resumo:'Alterna puxadas e remadas, com acessórios para bíceps e deltoide posterior.',
    exercicios:[
      ['Puxada no Pulley com Barra V','Costas',3,'8-12'],['Remada Sentada no Pulley','Costas',3,'8-12'],['Remada Curvada com Dois Halteres','Costas',2,'10-12'],['Face Pull','Costas',2,'12-15'],['Rosca Alternada com Halteres','Bíceps',3,'8-12'],['Rosca Martelo','Bíceps',2,'10-15']
    ]
  },
  {
    id:'pernas-maquinas-b', nome:'Pernas B · máquinas e halteres', objetivo:'Hipertrofia', nivel:'Intermediário', dias:4, grupo:'Pernas e glúteos', equipamentos:'Academia', diaSemana:'Sexta-feira',
    resumo:'Variação de pernas com movimentos para quadríceps, posteriores e glúteos.',
    exercicios:[
      ['Leg Press','Pernas',3,'8-12'],['Extensão de Pernas','Pernas',3,'10-15'],['Agachamento com Halteres','Pernas',3,'8-12'],['Cadeira Flexora Sentada','Pernas',3,'10-15'],['Elevação de Quadril com Barra','Glúteos',3,'8-12'],['Elevação de Panturrilha Sentada','Panturrilhas',2,'12-20']
    ]
  },
  {
    id:'gluteos-elastico-intermediario', nome:'Glúteos · elásticos intermediário', objetivo:'Hipertrofia', nivel:'Intermediário', dias:3, grupo:'Glúteos e pernas', equipamentos:'Casa · peso corporal/elástico', diaSemana:'Terça-feira',
    resumo:'Sessão com banda e movimentos de quadril; adapte resistência e amplitude ao aluno.',
    exercicios:[
      ['Agachamento na Caixa com Elásticos','Pernas',3,'8-12'],['Elevação de Quadril com Banda','Glúteos',3,'10-15'],['Extensão de Quadril com Banda','Glúteos',3,'10-15'],['Levantamento Terra Sumô com Elásticos','Pernas',3,'8-12'],['Ponte de Glúteo Unilateral','Glúteos',2,'8-12']
    ]
  },
  {
    id:'corpo-todo-elastico-c', nome:'Corpo todo em casa · elástico C', objetivo:'Geral', nivel:'Intermediário', dias:3, grupo:'Corpo todo', equipamentos:'Casa · peso corporal/elástico', diaSemana:'Sábado',
    resumo:'Terceira variação em casa, combinando banda e movimentos de peso corporal.',
    exercicios:[
      ['Agachamento com Elásticos','Pernas',3,'10-15'],['Supino com Elásticos','Peitoral',3,'10-15'],['Barra Fixa Assistida com Banda','Costas',3,'6-10'],['Bom Dia com Banda','Pernas',2,'10-15'],['Elevação Lateral com Banda','Ombros',2,'12-15'],['Prancha Lateral','Abdômen',2,'20-30 s']
    ]
  },
  {
    id:'peito-halteres-completo', nome:'Peito · halteres e peso corporal', objetivo:'Hipertrofia', nivel:'Intermediário', dias:4, grupo:'Peitoral e tríceps', equipamentos:'Academia', diaSemana:'Segunda-feira',
    resumo:'Variações de supino, crucifixo e extensão de tríceps para uma sessão de empurrar.',
    exercicios:[
      ['Supino com Halteres','Peitoral',3,'8-12'],['Supino Declinado com Halteres','Peitoral',3,'8-12'],['Crucifixo com Halteres','Peitoral',2,'10-15'],['Flexão em Pegada Fechada com Halter','Tríceps',2,'8-12'],['Extensão de Tríceps Declinada com Halteres','Tríceps',3,'10-15']
    ]
  },
  {
    id:'core-roda-intermediario', nome:'Core · roda e controle', objetivo:'Geral', nivel:'Intermediário', dias:3, grupo:'Abdômen e core', equipamentos:'Academia', diaSemana:'Terça-feira',
    resumo:'Complemento de core com exercícios de flexão e sustentação do tronco.',
    exercicios:[
      ['Roda Abdominal','Abdômen',3,'6-10'],['Abdominal na Polia','Abdômen',3,'10-15'],['Prancha','Abdômen',3,'30-45 s'],['Prancha Lateral','Abdômen',2,'20-40 s']
    ]
  },
  {
    id:'bracos-halteres-b', nome:'Braços B · halteres', objetivo:'Hipertrofia', nivel:'Intermediário', dias:4, grupo:'Bíceps e tríceps', equipamentos:'Academia', diaSemana:'Sábado',
    resumo:'Variação de braços com halteres para alternar com exercícios de polia ou barra.',
    exercicios:[
      ['Rosca Alternada com Halteres','Bíceps',3,'8-12'],['Rosca Martelo','Bíceps',3,'10-15'],['Extensão de Tríceps Declinada com Halteres','Tríceps',3,'10-15'],['Supino com Halteres em Pegada Fechada','Tríceps',3,'8-12'],['Desenvolvimento de Ombros com Halteres','Ombros',2,'8-12']
    ]
  },
  {
    id:'full-body-misto-rapido', nome:'Corpo todo · sessão compacta', objetivo:'Geral', nivel:'Iniciante', dias:2, grupo:'Corpo todo', equipamentos:'Academia', diaSemana:'Quarta-feira',
    resumo:'Ficha compacta com poucos movimentos para facilitar uma sessão mais curta.',
    exercicios:[
      ['Leg Press','Pernas',3,'8-12'],['Supino com Halteres','Peitoral',3,'8-12'],['Remada Sentada no Pulley','Costas',3,'8-12'],['Elevação de Quadril','Glúteos',2,'10-15'],['Abdominal 3/4','Abdômen',2,'10-15']
    ]
  },
  {
    id:'ppl-superior-inferior-5x', nome:'Empurrar, puxar e pernas · 5 dias', objetivo:'Hipertrofia', nivel:'Intermediário', dias:5, grupo:'PPL + superior/inferior', equipamentos:'Academia',
    resumo:'Programa de referência com duas passagens de membros superiores/inferiores. Ajuste exercícios, volume e dias ao aluno.',
    rotinas:[
      {nome:'Empurrar',diaSemana:'Segunda-feira',exercicios:[['Supino Reto com Barra','Peitoral',3,'6-10'],['Supino Inclinado com Halteres','Peitoral',3,'8-12'],['Desenvolvimento com Halteres','Ombros',3,'8-12'],['Elevação Lateral com Halteres','Ombros',2,'10-15'],['Tríceps na Polia com Corda','Tríceps',3,'10-15']]},
      {nome:'Puxar',diaSemana:'Terça-feira',exercicios:[['Remada Curvada com Barra','Costas',3,'6-10'],['Puxada Alta na Polia (Frente)','Costas',3,'8-12'],['Remada Baixa na Polia','Costas',2,'8-12'],['Rosca Direta com Barra Reta','Bíceps',3,'8-12'],['Rosca Martelo com Halteres','Bíceps',2,'10-15']]},
      {nome:'Pernas',diaSemana:'Quarta-feira',exercicios:[['Agachamento Livre com Barra','Pernas',3,'6-10'],['Leg Press 45º','Pernas',3,'8-12'],['Mesa Flexora','Pernas',3,'10-15'],['Stiff com Barra','Pernas',2,'8-12'],['Elevação de Panturrilha','Panturrilhas',3,'10-15']]},
      {nome:'Superior',diaSemana:'Quinta-feira',exercicios:[['Supino Inclinado com Barra','Peitoral',3,'8-12'],['Remada Curvada com Barra','Costas',3,'8-12'],['Puxada Alta na Polia (Frente)','Costas',2,'8-12'],['Elevação Lateral com Halteres','Ombros',2,'10-15'],['Rosca Alternada com Halteres','Bíceps',2,'10-15']]},
      {nome:'Inferior',diaSemana:'Sexta-feira',exercicios:[['Agachamento Goblet','Pernas',3,'8-12'],['Elevação Pélvica na Máquina','Glúteos',3,'8-12'],['Mesa Flexora','Pernas',3,'10-15'],['Avanço para trás com peso corporal','Pernas',2,'8-12'],['Prancha','Abdômen',3,'30-45 s']]}
    ]
  },
  {
    id:'grupamentos-5x', nome:'Grupamentos musculares · 5 dias', objetivo:'Hipertrofia', nivel:'Intermediário', dias:5, grupo:'Divisão por grupamentos', equipamentos:'Academia',
    resumo:'Programa de referência com sessões por grupamento. Ajuste frequência, volume e recuperação à rotina do aluno.',
    rotinas:[
      {nome:'Peito e tríceps',diaSemana:'Segunda-feira',exercicios:[['Supino Reto com Barra','Peitoral',3,'6-10'],['Supino Inclinado com Halteres','Peitoral',3,'8-12'],['Crucifixo com Halteres','Peitoral',2,'10-15'],['Tríceps na Polia com Corda','Tríceps',3,'10-15']]},
      {nome:'Costas e bíceps',diaSemana:'Terça-feira',exercicios:[['Remada Curvada com Barra','Costas',3,'6-10'],['Puxada Alta na Polia (Frente)','Costas',3,'8-12'],['Remada Baixa na Polia','Costas',2,'8-12'],['Rosca Direta com Barra Reta','Bíceps',3,'8-12']]},
      {nome:'Pernas',diaSemana:'Quarta-feira',exercicios:[['Agachamento Livre com Barra','Pernas',3,'6-10'],['Leg Press 45º','Pernas',3,'8-12'],['Mesa Flexora','Pernas',3,'10-15'],['Elevação de Panturrilha','Panturrilhas',3,'10-15']]},
      {nome:'Ombros e braços',diaSemana:'Quinta-feira',exercicios:[['Desenvolvimento com Halteres','Ombros',3,'8-12'],['Elevação Lateral com Halteres','Ombros',3,'10-15'],['Rosca Martelo com Halteres','Bíceps',3,'10-15'],['Tríceps na Polia com Corda','Tríceps',3,'10-15']]},
      {nome:'Posterior e glúteos',diaSemana:'Sexta-feira',exercicios:[['Stiff com Barra','Pernas',3,'8-12'],['Elevação Pélvica na Máquina','Glúteos',3,'8-12'],['Mesa Flexora','Pernas',3,'10-15'],['Avanço para trás com peso corporal','Pernas',2,'8-12']]}
    ]
  }
];
