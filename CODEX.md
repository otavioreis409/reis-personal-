# Contexto do projeto Reis Personal

## Sobre o app e o usuário

- O Reis Personal é um app web usado por alunos e amigos do usuário.
- O usuário está começando a aprender programação. Converse em português do Brasil, com explicações curtas, simples e sem jargão desnecessário.
- Preserve a experiência atual dos alunos e amigos; eles não precisam conhecer programação para usar o app.
- O app está feito em JavaScript, HTML e CSS e usa Firebase/Cloud Firestore. O documento principal utilizado é `app/reis_db`.

## Prioridade de trabalho atual

- Por enquanto, priorize melhorias funcionais, correções de bugs e melhorias visuais.
- Faça mudanças pequenas e relacionadas ao pedido, preservando os fluxos que já funcionam.
- Atualização da base de dados, melhorias de segurança, login com e-mail e senha e hospedagem no Vercel são planos para o futuro. Não iniciar essas tarefas automaticamente; aguardar o usuário pedir para prosseguir.

## Preferências e limites já definidos

- **Não mexer na segurança do banco de dados por enquanto.** O usuário decidiu manter o funcionamento atual e não executar agora o plano de migração de regras.
- Não alterar regras do Firestore, dados reais, usuários, permissões ou configurações do Firebase sem uma nova autorização clara e específica.
- Não incluir credenciais de servidor, tokens ou chaves privadas no código ou no repositório.

## Histórico funcional recente

- O usuário pediu uma revisão de funcionamento no Safari, aceitação de mensalidade zero ao adicionar aluno, ajuste de diagramação do timer e conclusão automática da série quando o timer terminar.
- Também apontou que o aviso de recorde pessoal (PR) ficava parado sobre a tela em um iPhone.
- Foram feitas alterações em `app.js` e `estilo.css` para esses comportamentos. Elas foram registradas no commit `ac997e3` e enviadas à branch `master` do GitHub.
- O envio ao GitHub foi confirmado, mas isso não confirmou uma publicação do app. A hospedagem atual não foi identificada; o Vercel é uma opção futura indicada pelo usuário.
- A verificação visual no Safari não foi concluída; não afirmar que houve teste em iPhone/Safari.

## Cuidados ao trabalhar no repositório

- Leia também `AGENTS.md` e `CLAUDE.md` antes de mudanças relevantes e siga as orientações locais.
- Confira o estado do Git antes de editar ou publicar. Há arquivos de prévia locais que podem não fazer parte de uma tarefa; não os inclua sem necessidade.
- Preserve os dados existentes do Firestore e os campos que o app já utiliza.
- Não diga que algo foi testado, enviado ou publicado sem confirmação correspondente. Enviar ao GitHub e publicar o site são etapas diferentes.
- Ao encerrar uma tarefa, explique em português simples o que mudou e se está local, no GitHub ou efetivamente publicado.
