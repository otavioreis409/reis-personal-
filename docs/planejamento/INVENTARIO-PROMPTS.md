# Inventário de prompts do Reis Personal

Atualizado em 30/11/2026. Nove fichas ligadas ao [painel de andamento](PAINEL.md), adaptadas para trabalhar no projeto com o Codex.

## Como usar

Escolha uma ficha e peça sua execução pelo código, por exemplo: “Execute a M01 do inventário”. A existência destes textos não significa que as tarefas já foram executadas.

As etiquetas indicam limites e dependências. **Só leitura** permite inspeção, sem alteração do app ou dos dados. **Conta de teste** depende de acesso apropriado. **Precisa de decisão** identifica escolhas ainda abertas. A criação deste inventário não autoriza envio de mensagens, publicação ou mudanças em produção.

## Índice

| Código | Tarefa | Etapa |
| --- | --- | --- |
| [M01](#m01) | Conferir as pendências registradas | Agora |
| [M02](#m02) | Reavaliar os achados antigos de segurança | Agora |
| [M03](#m03) | Conferir execução e histórico de treino | Agora |
| [M04](#m04) | Conferir backup e restauração | Agora |
| [M05](#m05) | Conferir acesso e recuperação de senha | Depois |
| [M06](#m06) | Revisar calendário e comparação no celular | Depois |
| [M07](#m07) | Conferir Cooper e biblioteca | Depois |
| [M08](#m08) | Escolher uma melhoria de uso diário | Depois |
| [M09](#m09) | Planejar o piloto para vários personais | Futuro |

## Orientação comum aos prompts

Leia as instruções do projeto e confira o Git antes de trabalhar. Preserve alterações de outros chats. Use o código e o ambiente atuais como evidência. Ao terminar, atualize a linha correspondente no painel, registrando o resultado, a verificação e o que continua pendente. Não marque uma conferência como concluída apenas porque existe código para o recurso.

## M01

### Conferir as pendências registradas

**Etapa:** Agora · **Etiqueta:** Só leitura

**Situação:** O CODEX reúne resultados históricos e pontos ainda sem confirmação atual.

**Por que importa:** Evita repetir correções ou começar por uma hipótese antiga.

**Antes de começar:** Nenhuma.

**Prompt para executar:**

```text
Leia as instruções do projeto, confira o Git e compare as pendências do CODEX.md com o código e o histórico atual. Não altere o app. Para cada item, registre: situação, evidência com arquivo e linha ou commit, o que falta verificar e próximo passo. Separe confirmação histórica de verificação atual. Não declare produção validada com base apenas no código. Atualize apenas a documentação de planejamento com os resultados.
```

**Critério de conclusão:** Todas as pendências classificadas, com evidência ou limite explícito.

## M02

### Reavaliar os achados antigos de segurança

**Etapa:** Agora · **Etiqueta:** Só leitura nesta etapa

**Situação:** Há registro histórico de possível conteúdo inseguro no histórico e exposição de dados pelo ranking. A situação atual está por verificar.

**Por que importa:** Ajuda a proteger registros dos alunos antes de ampliar o uso.

**Antes de começar:** Usar o levantamento M01.

**Prompt para executar:**

```text
Reavalie os dois achados históricos citados no CODEX no código atual: conteúdo de Reps/RPE no histórico e dados de colegas retornados no ranking. Trace entrada, processamento, exibição e verificações de acesso. Consulte as orientações de segurança aplicáveis. Não execute ataques contra produção nem altere permissões ou dados. Relate evidências, condições necessárias, limitações e uma correção proposta somente se o problema ainda se aplicar.
```

**Critério de conclusão:** Cada achado classificado e fundamentado; correções necessárias viram tarefas próprias.

## M03

### Conferir execução e histórico de treino

**Etapa:** Agora · **Etiqueta:** Conta e ambiente de teste

**Situação:** O histórico registra correções de finalização e cancelamento; o fluxo completo precisa de evidência atual.

**Por que importa:** O aluno precisa confiar que o treino e as séries foram registrados.

**Antes de começar:** Conta de teste disponível; identificar ambiente antes de gravar.

**Prompt para executar:**

```text
Mapeie no Reis Personal o fluxo de abrir ficha, registrar séries, finalizar, cancelar e consultar histórico. Em ambiente e conta de teste autorizados, verifique persistência após recarregar, ausência de duplicação e tratamento de falha de conexão. Não use contas reais de alunos. Se faltar acesso de teste, faça a análise local e registre a parte bloqueada. Documente passos, resultado esperado e observado, sem afirmar execução onde houve apenas leitura.
```

**Critério de conclusão:** Resultados por etapa registrados e falhas reproduzíveis convertidas em tarefas.

## M04

### Conferir backup e restauração

**Etapa:** Agora · **Etiqueta:** Ambiente isolado necessário

**Situação:** A restauração completa segue sem comprovação no contexto do projeto.

**Por que importa:** Ter um arquivo de backup não garante que seja possível recuperar os registros.

**Antes de começar:** Ambiente isolado e cópia apropriada para teste.

**Prompt para executar:**

```text
Inspecione exportação e importação de backup, identidades e vínculos entre registros. Prepare um roteiro de restauração em ambiente isolado, com dados de teste. Não importe o backup antigo em produção. Se o ambiente estiver disponível e autorizado, execute e compare contagens, vínculos e amostras; caso contrário, registre o impedimento. Identifique separadamente os dados recuperáveis e os que dependem de outros mecanismos.
```

**Critério de conclusão:** Restauração isolada conferida ou impedimento documentado; não encerrar como validada sem execução.

## M05

### Conferir acesso e recuperação de senha

**Etapa:** Depois · **Etiqueta:** Conta de teste; envio de e-mail depende de autorização

**Situação:** O contexto registra primeiro acesso bem-sucedido e confirmação de entrega de e-mail ainda pendente.

**Por que importa:** Problemas de acesso impedem o aluno de usar o restante do app.

**Antes de começar:** Conta de teste e destinatário autorizados para eventual envio.

**Prompt para executar:**

```text
Revise primeiro acesso e recuperação de senha no código e nas configurações acessíveis. Não peça senhas, tokens nem credenciais SMTP. Não dispare mensagens sem autorização para o destinatário de teste. Quando houver autorização, confira recebimento e conclusão do fluxo. Registre separadamente análise do código, entrega do e-mail e acesso concluído. Não desative confirmação de e-mail como atalho.
```

**Critério de conclusão:** Cada etapa do acesso tem resultado e evidência; pontos não executados ficam pendentes.

## M06

### Revisar calendário e comparação no celular

**Etapa:** Depois · **Etiqueta:** Revisão visual

**Situação:** O contexto registra calendário e comparação de treinos; a experiência atual precisa ser conferida.

**Por que importa:** Facilita consultar o planejamento e entender a evolução.

**Antes de começar:** Dados de teste para comparar telas.

**Prompt para executar:**

```text
Revise calendário e comparação de treinos com larguras de celular e computador. Confira navegação entre datas, estados vazios, textos, botões, rolagem e coerência dos valores com os registros de teste. Liste problemas observados com tela, ação, efeito e prioridade. Não redesenhe todo o app nem altere a regra de treino nesta revisão.
```

**Critério de conclusão:** Lista objetiva de problemas ou verificações aprovadas, com evidência visual quando disponível.

## M07

### Conferir Cooper e biblioteca

**Etapa:** Depois · **Etiqueta:** Só leitura; não sincronizar automaticamente

**Situação:** A documentação distingue arquivos locais de modelos e exercícios efetivamente disponíveis no banco.

**Por que importa:** Evita prometer conteúdo que o usuário ainda não consegue acessar.

**Antes de começar:** Acesso de leitura apropriado para verificação autenticada.

**Prompt para executar:**

```text
Compare a implementação local de Cooper, modelos de treino e catálogo com o que estiver disponível à conta de teste. Não importe nem sincronize registros. Confira a liberação do Cooper para o aluno correto e a preservação de instruções nos exercícios. Registre o que foi observado localmente e remotamente em separado. Não trate ritmos derivados do Cooper como zonas individualmente validadas.
```

**Critério de conclusão:** Disponibilidade descrita por perfil e ambiente; diferenças geram tarefas específicas.

## M08

### Escolher uma melhoria de uso diário

**Etapa:** Depois · **Etiqueta:** Precisa de decisão

**Situação:** A próxima mudança de experiência ainda precisa de uma dificuldade concreta como ponto de partida.

**Por que importa:** Mantém o trabalho focado no que reduz esforço para treinador ou aluno.

**Antes de começar:** Escolher a dificuldade após as conferências anteriores.

**Prompt para executar:**

```text
Use os problemas confirmados no painel para propor até três melhorias pequenas de uso diário. Para cada uma, descreva quem é afetado, situação atual, comportamento desejado, esforço aproximado e critério de aceitação. Recomende uma e peça a escolha de Otávio se houver alternativas que mudem materialmente o resultado. Não implemente funcionalidades apenas porque aparecem nos PDFs de referência.
```

**Critério de conclusão:** Uma melhoria escolhida com escopo e resultado esperado claros.

## M09

### Planejar o piloto para vários personais

**Etapa:** Futuro · **Etiqueta:** Precisa de decisão; planejamento

**Situação:** A versão para vários treinadores está documentada como possibilidade futura.

**Por que importa:** Permite expandir com limites claros para contas, dados e suporte.

**Antes de começar:** Resolver pendências relevantes da base e definir participantes do piloto.

**Prompt para executar:**

```text
Leia MULTIPERSONAIS.md e o painel atualizado. Proponha um piloto pequeno com critérios de entrada e saída, contas de teste de duas redes, matriz de acesso e decisões pendentes de cadastro, cobrança e suporte. Não convide pessoas, não habilite cobrança nem altere permissões. Separe capacidades existentes de requisitos ainda não implementados.
```

**Critério de conclusão:** Plano do piloto com dependências e critérios verificáveis; não equivale a lançamento.
