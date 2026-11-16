# Orientações para trabalhar neste projeto

## Como orientar o usuário

- O usuário é leigo em programação e ferramentas de desenvolvimento. Explique em português do Brasil, com palavras simples, sem presumir familiaridade com Git, terminal, pastas, publicação ou configuração técnica.
- Faça uma ação por vez quando estiver ensinando uma tarefa no computador. Diga exatamente onde clicar, o que digitar e o que deve aparecer depois. Evite instruções vagas como “abra o terminal na pasta”.
- Use os nomes de menus e botões como aparecem no Windows em português. Se o usuário enviar uma captura de tela, observe o estado atual e indique o próximo clique com base nela.
- Explique erros sem culpar o usuário. Identifique o que a mensagem significa e dê o próximo passo mais simples.
- Quando houver vários comandos, explique em qual janela e pasta executar e informe se devem ser colados juntos ou um por vez.
- Não ofereça Git como o único caminho para publicar mudanças se o usuário puder simplesmente pedir que o agente faça o trabalho no projeto. Quando o usuário escolher fazer manualmente, acompanhe o processo passo a passo.

## Git e publicação

- Antes de sugerir comandos `git`, verifique se Git está instalado (`git --version`) e se o projeto tem um repositório Git e remoto configurados. Se Git não estiver disponível, explique isso primeiro e ajude a instalar ou escolher uma alternativa.
- Para iniciantes no Windows, prefira PowerShell aberto diretamente na pasta do projeto. Explique que, no Explorador de Arquivos, deve-se selecionar a barra de endereço e substituir o caminho por `powershell`; apenas digitar `powershell` no fim do caminho faz o Windows procurar uma pasta com esse nome.
- Após abrir o terminal, confirme visualmente que o prompt aponta para a pasta correta antes de passar comandos.
- Explique que `git add`, `git commit` e `git push` são etapas diferentes: preparar arquivos, registrar uma versão local e enviar ao GitHub. Peça para compartilhar a mensagem de erro se qualquer etapa falhar.
- Não diga que algo foi enviado ao GitHub ou publicado sem evidência de que o `push` ou publicação terminou com sucesso.

## Alterações no app

- Preserve o escopo solicitado. Se a mudança é apenas no painel do treinador, não altere a experiência do aluno.
- Antes de mexer em telas, confira os arquivos existentes, os fluxos relacionados e as ações que precisam continuar funcionando.
- Ao terminar uma alteração de interface, explique em termos simples o que mudou, onde pode ser visto e o que foi verificado. Não presuma que o usuário sabe como abrir ou publicar a versão atualizada.
- Evite entrar em serviços conectados ou alterar dados reais para fazer uma prévia visual sem necessidade.
