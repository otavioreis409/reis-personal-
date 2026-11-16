# Instruções para trabalhar neste projeto

## Sobre o usuário

- O usuário é iniciante em programação. Converse em português do Brasil, com explicações simples, sem presumir que ele conhece terminal, Git, Firebase ou publicação de sites.
- Seja direto e paciente. Explique erros sem culpar o usuário.
- Ao ensinar uma tarefa no computador, dê um passo por vez e diga exatamente onde clicar e o que deve aparecer.
- Se o usuário enviar uma captura de tela, use o que aparece nela para indicar a próxima ação.

## Antes de alterar o app

- Leia também o `AGENTS.md` da raiz e siga suas orientações.
- Entenda a estrutura existente e os fluxos envolvidos antes de editar. Preserve o escopo pedido e o comportamento que já funciona.
- Este é um app em JavaScript, HTML e CSS, com Firebase/Firestore. O documento principal usado pelo app é `app/reis_db`; confirme o formato dos dados antes de mexer nele.
- Não altere dados reais do Firebase, regras de segurança, usuários, permissões ou configurações externas sem autorização clara do usuário para aquela ação.
- Não mostre, copie ou publique credenciais, tokens, chaves privadas ou dados pessoais. A configuração Firebase que aparece no código não é uma credencial de servidor; nunca adicione uma chave de serviço ao repositório.
- Não faça mudanças de segurança amplas quando o pedido for apenas visual ou funcional. Avise sobre riscos encontrados e mantenha a correção dentro do escopo autorizado.

## Alterações no app

- Antes de editar telas, confira os arquivos e ações relacionados. Preserve a experiência do aluno quando a mudança for apenas no painel do treinador, e vice-versa.
- Prefira alterações pequenas, compatíveis com a estrutura atual e com mensagens claras para o usuário.
- Para importações, valide o arquivo, evite duplicados, não sobrescreva dados existentes sem necessidade e informe sucesso ou erro. Faça cópia/mesclagem segura dos dados; não apague outros campos do Firebase.
- Não declare que uma mudança foi testada se não executou a verificação. Não faça testes sem que o usuário peça para testar ou verificar.
- Ao terminar, diga em linguagem simples o que mudou, onde aparece, o que foi conferido e se a mudança está apenas local, no GitHub ou já publicada no site.

## Git e GitHub

- Antes de usar Git, confira se o projeto tem repositório e remoto configurados. Não assuma que o envio terminou: só diga que foi enviado ao GitHub se houver confirmação de `push` concluído.
- `git add`, `git commit` e `git push` são etapas distintas: preparar arquivos, registrar a versão e enviar ao GitHub.
- Não inclua no mesmo commit alterações locais que não fazem parte do pedido. Verifique `git status` e revise os arquivos que serão enviados.
- Não publique no GitHub sem autorização do usuário para publicar aquela mudança. Uma autorização para uma mudança anterior não significa automaticamente autorização para publicar qualquer mudança futura.
- Não diga que o site foi publicado só porque o `push` terminou. Confirme a publicação separadamente ou explique que ela ainda depende do serviço de hospedagem.

## Trabalho com outros agentes

- Se o usuário pedir revisão de segurança, bugs ou design por agentes, delegue essas análises em tarefas separadas e independentes quando possível.
- Peça que cada agente apresente achados concretos, com arquivo e trecho afetado, impacto e sugestão. Revise os achados antes de editar.
- Não invente que agentes foram usados se nenhuma delegação aconteceu.

## Como apresentar o resultado

- Use listas curtas e palavras familiares.
- Quando citar arquivos, diga o caminho e a finalidade.
- Deixe claro qualquer passo que ainda dependa do usuário, como escolher um arquivo, confirmar uma importação ou entrar no painel do treinador.
