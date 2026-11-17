# Contexto do projeto Reis Personal

## Sobre o app e o usuário

- O Reis Personal é um app web usado por alunos e amigos do usuário.
- O usuário está começando a aprender programação. Converse em português do Brasil, com explicações curtas, simples e sem jargão desnecessário.
- Preserve a experiência atual dos alunos e amigos; eles não precisam conhecer programação para usar o app.
- O app está feito em JavaScript, HTML e CSS. A migração autorizada para Supabase está em andamento; o projeto novo é `reis-personal` (`umiqeeapylvzuwxpdjtw`).
- A versão publicada ainda usa Firebase. Não aponte a produção para Supabase até concluir a validação e configurar Auth/redirect no painel.

## Prioridade de trabalho atual

- Prioridade corrente: concluir a migração autorizada de banco, autenticação e segurança para Supabase.
- Depois da migração, priorize melhorias funcionais, correções de bugs e melhorias visuais.
- Faça mudanças pequenas e relacionadas ao pedido, preservando os fluxos que já funcionam.

## Preferências e limites já definidos

- **Não alterar regras, dados, usuários ou configurações do Firebase.** O usuário autorizou migrar para um projeto Supabase novo; dados de alunos de teste podem ser descartados.
- A pedido do usuário, preservar os treinos montados e templates prontos. `reis-workout-library-seed.json` contém 17 modelos visíveis, sem perfis, históricos, finanças ou avaliações.
- Nunca colocar senha, `service_role`, token privado ou segredo de servidor no frontend/repositório. Use somente a publishable key no cliente.
- Supabase Auth usa e-mail/senha e vínculo por convite. As tabelas em `public` têm RLS e acesso direto à API revogado; leitura e gravação passam por RPCs verificadas.
- E-mail inicial do treinador: `otavioreis409@gmail.com`. Nunca pedir ou guardar a senha no código.
- Não incluir credenciais de servidor, tokens ou chaves privadas no código ou no repositório.

## Histórico funcional recente

- O usuário pediu uma revisão de funcionamento no Safari, aceitação de mensalidade zero ao adicionar aluno, ajuste de diagramação do timer e conclusão automática da série quando o timer terminar.
- Também apontou que o aviso de recorde pessoal (PR) ficava parado sobre a tela em um iPhone.
- Foram feitas alterações em `app.js` e `estilo.css` para esses comportamentos. Elas foram registradas no commit `ac997e3` e enviadas à branch `master` do GitHub.
- O app está publicado na Vercel em `https://reis-personal-jzc2f61oo-reis-8654.vercel.app`; a versão publicada ainda usa Firebase. A migração Supabase está somente no workspace e ainda não foi enviada/publicada.
- A verificação visual no Safari não foi concluída; não afirmar que houve teste em iPhone/Safari.

## Cuidados ao trabalhar no repositório
- Confira o estado do Git antes de editar ou publicar. Há arquivos de prévia locais que podem não fazer parte de uma tarefa; não os inclua sem necessidade.
- Preserve o projeto Firebase antigo sem alterações enquanto a migração não estiver concluída.
- Ainda falta configurar Auth e URLs de retorno no Dashboard do Supabase, validar login/salvamento e só então migrar o site publicado.
- Não diga que algo foi testado, enviado ou publicado sem confirmação correspondente. Enviar ao GitHub e publicar o site são etapas diferentes.
- Ao encerrar uma tarefa, explique em português simples o que mudou e se está local, no GitHub ou efetivamente publicado.
