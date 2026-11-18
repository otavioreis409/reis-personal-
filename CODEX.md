# Contexto do App Reis Personal

## Projeto

- App web em HTML, CSS e JavaScript para alunos e treinador; deve funcionar em Android, iOS e computador.
- Produção: https://reis-personal.vercel.app
- Banco e autenticação de produção: Supabase `reis-personal` (`umiqeeapylvzuwxpdjtw`).
- Converse em português do Brasil, com instruções curtas e concretas; o usuário está começando a programar.

## Regras de trabalho

- Não alterar o Firebase antigo.
- Não incluir senha, token privado, `service_role` ou segredo no código ou repositório. Só usar a chave publicável no frontend. Nunca pedir a senha de app do SMTP.
- Preservar os treinos e modelos. O backup antigo não foi importado: revisar identidades e duplicatas antes de qualquer importação.
- Verificar o estado do Git antes de editar ou publicar. Não incluir arquivos locais não relacionados sem necessidade; em especial, revisar `demo-acesso-links.*`, `previa-aluno.*` e `supabase/.gitignore` antes de adicionar.
- Distinguir alteração local, envio ao GitHub e publicação na Vercel/Supabase. Não afirmar que uma etapa terminou sem confirmação.
- Antes de publicar mudanças do banco, conferir migrations e estado remoto. O CLI Supabase não está vinculado/autenticado neste computador; o usuário aplicou as correções recentes pelo SQL Editor. Não executar `db push` sem verificar o histórico remoto para evitar reaplicar migrations sem registro.

## Estado e decisões atuais

- A migração principal para Supabase está em produção; manter a configuração pública do Supabase apontando para `https://reis-personal.vercel.app`.
- O primeiro acesso do aluno requer cadastro prévio do treinador com o mesmo e-mail. O SMTP personalizado Gmail foi configurado, mas o recebimento de e-mail de autenticação ainda não foi confirmado. Se falhar, verificar logs/Auth/remetente; não desativar confirmação de e-mail como atalho.
- Os 17 modelos de treino de `reis-workout-library-seed.json` foram preservados no Supabase.
- O backup `C:\Users\otavi\Downloads\backup_reis_personal_2026-11-17.json` tem 8 perfis e não foi importado: dois e-mails não correspondem aos alunos atuais e há uma colisão de identificador. Comparar registros antes de importar.
- O problema em que os alunos não recebiam suas rotinas foi causado pelo `jsonb_set` da função `reis_get_app_data`: ele não cria objetos JSON intermediários. A migration `supabase/migrations/20261118030000_fix_student_payload_json_paths.sql` corrigiu a montagem do payload. O usuário aplicou a migration no SQL Editor e confirmou que os treinos do aluno Otavio Reis apareceram.
- Migration aplicada manualmente também pode não estar registrada na tabela de histórico do Supabase. Verificar antes de sincronizar migrations pelo CLI.
- O campo de horas de sono foi movido para o cartão Sono na tela do aluno; água continua em “Ajustar valores de hoje”. Commit publicado: `e51aa5b`.
- Correções do payload de rotinas foram enviadas ao GitHub nos commits `9858478`, `618e6ba` e `b3fe558`; a última migration é a correção efetiva confirmada pelo usuário.
- Correção nova publicada no commit `fc92507`: finalizar/cancelar treino agora remove a chave correta de sessão ativa, e uma sessão antiga já salva no histórico é descartada em vez de restaurada. `app.js` já respondeu com essa versão na Vercel.
- Migration `supabase/migrations/20261118040000_fix_section_saves_and_chat.sql` aplicada manualmente pelo usuário no SQL Editor do Supabase. O usuário confirmou que o app está funcionando; a migration corrige gravações JSON do ranking e do chat criando a seção pai e mantendo as validações de acesso.
- Revisão estática local em 2026-11-18 encontrou e corrigiu falsos sucessos em salvamento de rotinas/modelos, recuperação local de treino finalizado quando o Supabase falha, escape de aspas em conteúdo renderizado e identificadores de novos alunos repetidos; a chave Gemini deixou de ser persistida em `localStorage`.
- `vercel.json` local acrescenta `nosniff`, bloqueio de iframe, política de referrer e restrições a câmera/microfone/geolocalização. Ainda não publicado; cabeçalhos da resposta pública observados: HSTS presente, demais cabeçalhos ainda não estavam servidos.
- Verificação local atual: `node --check` nos três scripts, escape HTML simples, JSON de `vercel.json` e `git diff --check` passaram. Fluxos autenticados no Supabase e publicação ainda não foram verificados nesta revisão.
- O SMTP e a migração do backup permanecem pendências separadas; não reabrir sem relação com o pedido atual.

## Verificação recente

- `node --check` passou em `app.js`, `catalogo-treinos.js`, `importador-exercicios.js` e `demo-acesso-links.js`.
- A página pública, CSS e scripts externos principais responderam HTTP 200. A tela de entrada abriu sem erros de console; alternar cadastro e validar recuperação sem e-mail funcionaram.
- A revisão foi limitada à sessão sem login, numa janela de 714 px. Não foram testados fluxos autenticados que gravam dados, Safari/iOS, nem breakpoints móveis e desktop completos. Não afirmar que o app inteiro está livre de bugs.

## Atualização confirmada em 2026-11-18

- Exclusão de modelos e fichas foi alterada para salvar imediatamente no Supabase; o botão “Desfazer” restaura o registro no banco. O bootstrap automático da biblioteca vazia foi removido para não recriar modelos excluídos. Commit `9454b48` inclui essas correções e os ajustes de grupo/convite.
- Grupos do ranking agora persistem após atualizar. A função SQL de gravação antes barrava `grupos` e `convites` para alunos. O usuário aplicou a migration `supabase/migrations/20261118050000_allow_student_ranking_groups.sql` pelo SQL Editor.
- Para convidar no ranking, não se usa link: o criador escolhe um colega listado no grupo; o convidado aceita na aba Ranking. O convidado precisa ter conta ativa sob o mesmo treinador e o treinador precisa liberar o ranking.
- A lista de colegas na tela do aluno passou a expor apenas nomes dos alunos da mesma equipe e o status de liberação do ranking; outros dados do perfil permanecem ocultos. O usuário aplicou a migration `supabase/migrations/20261118060000_show_classmates_for_group_invites.sql` manualmente. Um bug adicional no frontend substituía essa lista pelo próprio perfil do aluno; o commit `b58c60e` corrigiu a mesclagem. O usuário confirmou que a lista e o fluxo de convite passaram a funcionar.
- O botão “Instalar app” aparece para aluno e treinador autenticados quando o site está no navegador, e fica oculto em modo instalado/standalone. No iOS mostra instruções do Safari; Android usa o prompt nativo quando disponível. Commit `e56db15`; publicação de produção Vercel confirmada como READY.
- Commits recentes publicados em `master`: `51b2f2c`, `9454b48`, `970b259`, `b58c60e` e `e56db15`. Verificação local mais recente: `node --check app.js` e `git diff --check` passaram. O usuário confirmou o funcionamento da lista de convites e do botão de instalação.
- O conector Supabase deste ambiente respondeu “You do not have permission” nas tentativas de leitura e aplicação de migrations. Migrations `0500` e `0600` foram aplicadas manualmente pelo usuário; não afirmar que foram verificadas remotamente pelo conector.
- Continuam sem relação com este trabalho e devem ser preservados: `PLANEJAMENTO-FUTURO-MULTIPERSONAIS.md`, `demo-acesso-links.*`, `previa-aluno.*` e `supabase/.gitignore`.

## Acessibilidade e backup — 2026-11-18

- A navegação do aluno usa abas ARIA com seleção anunciada e suporte às teclas ←/→, Home e End. Foco visível reforçado; textos secundários têm contraste maior; controles principais ganham áreas de toque mínimas de 44 px em dispositivos touch.
- Backup JSON agora valida versão, estrutura e tamanho máximo de 25 MB antes de restaurar, baixa cópia de segurança antes de substituir os dados e avisa que o arquivo contém informações pessoais. Exportação CSV inclui status do mês, quantidade de treinos e data do último treino, com proteção para abrir no Excel/planilhas.
- Alterações locais ainda não publicadas: `index.html`, `app.js`, `estilo.css` e este documento. Preservar arquivos não relacionados listados acima.
