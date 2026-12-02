# Painel de melhorias do Reis Personal

Atualizado em 02/12/2026.

Lista de tarefas e andamento das atualizações do app. A direção proposta é consolidar o funcionamento atual, melhorar a rotina do treinador e do aluno e, depois, preparar a versão para vários personais.

## Visão geral

**9 tarefas planejadas · 9 a fazer · 0 em andamento · 0 concluídas.** Contagem inicial em 30/11/2026; atualizar junto com os estados da tabela.

- [Resumo do projeto e prioridades](RESUMO-PROJETO.md): panorama, jornadas e sequência de trabalho.
- [Inventário de prompts](INVENTARIO-PROMPTS.md): uma ficha por tarefa, com contexto e critério de conclusão.

## Como acompanhar

Use os estados **A fazer**, **Em andamento**, **Bloqueado** e **Concluído**. Mantenha uma tarefa principal em andamento. Ao encerrá-la, registre o resultado e a verificação realizada no histórico abaixo.

Uma alteração pode estar concluída localmente e ainda não publicada. Registre a publicação separadamente, com a confirmação do provedor. Alterações no banco e sincronizações de dados também precisam de confirmação própria.

## Próximo passo

**M01 — Conferir as pendências registradas.** Revisar o código atual e o histórico de correções para transformar as dúvidas em tarefas concretas. Os itens abaixo vêm do [contexto do projeto](../../CODEX.md); não representam defeitos confirmados na versão atual.

## Lista de tarefas

| ID | Prioridade | Melhoria ou conferência | Andamento | Critério para concluir |
| --- | --- | --- | --- | --- |
| [M01](INVENTARIO-PROMPTS.md#m01) | Alta | Conferir as pendências do CODEX e o que já foi resolvido | A fazer | Cada pendência classificada como resolvida, reproduzida ou ainda sem confirmação, com evidência e próximo passo |
| [M02](INVENTARIO-PROMPTS.md#m02) | Alta | Reavaliar os achados antigos de acesso a dados e conteúdo no histórico | A fazer | Verificar se os achados ainda se aplicam; se necessário, abrir tarefas específicas de correção |
| [M03](INVENTARIO-PROMPTS.md#m03) | Alta | Conferir o ciclo de treino do aluno | A fazer | Com conta de teste, abrir a ficha, registrar séries, finalizar ou cancelar e conferir o resultado após recarregar |
| [M04](INVENTARIO-PROMPTS.md#m04) | Alta | Conferir backup e restauração | A fazer | Restaurar uma cópia em ambiente de teste e comparar os registros, preservando os dados reais |
| [M05](INVENTARIO-PROMPTS.md#m05) | Média | Conferir primeiro acesso e recuperação de senha | A fazer | Confirmar recebimento do e-mail e conclusão dos fluxos com conta de teste |
| [M06](INVENTARIO-PROMPTS.md#m06) | Média | Conferir calendário e comparação de treinos no celular | A fazer | Validar navegação, leitura e dados exibidos; registrar ajustes concretos encontrados |
| [M07](INVENTARIO-PROMPTS.md#m07) | Média | Conferir Cooper, modelos e catálogo disponíveis ao usuário correto | A fazer | Verificar os fluxos autenticados e distinguir dados existentes de sincronizações ainda necessárias |
| [M08](INVENTARIO-PROMPTS.md#m08) | Média | Escolher a próxima melhoria de uso diário | A fazer | Registrar uma dificuldade real, a mudança desejada e como verificar que ela foi resolvida |
| [M09](INVENTARIO-PROMPTS.md#m09) | Futura | Preparar piloto para vários personais | A fazer | Definir escopo e validar a separação entre duas redes de teste conforme o plano específico |

M02 a M07 podem ser reduzidas ou encerradas se M01 encontrar comprovação suficiente. M08 depende da escolha da dificuldade que mais atrapalha o uso. M09 segue o [plano para vários personais](MULTIPERSONAIS.md).

## Etapas propostas

1. **Consolidar a base:** conferir pendências e resolver problemas confirmados que afetem dados, acesso ou treino.
2. **Melhorar o uso diário:** escolher uma dificuldade por vez e simplificar o fluxo correspondente, com atenção ao celular.
3. **Expandir o produto:** preparar o piloto para outros treinadores após validar a separação dos dados.

Datas de entrega serão definidas conforme o tamanho das tarefas. Esta lista organiza o trabalho; não inicia automaticamente correções, publicações ou alterações em dados reais.

## Registro de atualizações

| Data | Item | Resultado | Verificação | Publicação |
| --- | --- | --- | --- | --- |
| 30/11/2026 | Planejamento | Adicionados resumo do projeto e nove fichas de prompts inspirados nas referências | Conferência de correspondência entre IDs e links | Somente documentação local |
| 30/11/2026 | Organização | Criado este painel com prioridades, andamento e critérios de conclusão | Leitura da documentação e revisão dos links locais | Somente documentação local; sem publicação do app |
| 02/12/2026 | Manutenção | Corrigidos escape no histórico, confirmação do salvamento da sugestão de corrida, atualização da biblioteca somente após gravação confirmada e interrupção do importador após falha; README e contexto do projeto atualizados | Revisão estática dos fluxos e do diff; testes não executados | Alterações locais; nada enviado ao GitHub ou publicado no app |

## Modelo para detalhar uma tarefa

Copie este bloco quando uma tarefa precisar de mais detalhes:

```text
ID e título:
Andamento: A fazer
Problema ou objetivo:
Mudança prevista:
Critério para concluir:
Dependências ou impedimentos:
Resultado e verificação:
Publicação: não realizada / confirmada em [data e referência]
Dados ou banco: não alterados / alteração confirmada em [ambiente e referência]
```
