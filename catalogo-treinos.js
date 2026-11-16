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
  }
];
