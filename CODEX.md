# Reis Personal — base do projeto
Atualizado em 29/11/2026. Este é o contexto principal para continuar o trabalho; o código e o estado dos serviços precisam ser conferidos antes de alterações.

## Objetivo e escopo
Aplicativo web de treinamento para treinador e alunos, em HTML, CSS e JavaScript, com uso em celular e computador. O foco é o Reis Personal. Forma/APP 2.0 é outro projeto. A versão para vários personais continua como planejamento, não como produto validado.

## Onde trabalhar
- Código principal: `C:/Users/otavi/OneDrive/Documentos/reis personal/reis-personal-`.
- Pasta das conversas, referências e prévias: `C:/Users/otavi/OneDrive/Documentos/ReisPersonal/Materiais`.
- GitHub: https://github.com/otavioreis409/reis-personal-
- Endereço de produção registrado: https://reis-personal.vercel.app
- Banco/autenticação registrados: Supabase reis-personal, identificador público `umiqeeapylvzuwxpdjtw`.
- Não editar uma cópia antiga ou o worktree de segurança supondo que sejam o código principal.
- Índice organizacional: `C:/Users/otavi/OneDrive/Documentos/ReisPersonal/Materiais/README.md`.

## Como colaborar
- Português do Brasil, explicações simples e curtas. Em instruções manuais, um passo por vez.
- Avançar autonomamente nas etapas reversíveis autorizadas. Perguntar quando a resposta mudar o resultado ou for necessária; continuar partes independentes.
- Ler instruções locais e conferir Git antes de editar. Preservar alterações de outros chats.
- Não publicar, migrar nem enviar mensagens por causa de uma tarefa de documentação.
- Separar arquivo local, commit, envio ao GitHub, deploy e gravação real no banco. Só declarar cada etapa concluída com evidência.
- Fazer verificações mínimas pertinentes, sem testes por rotina.

## Mapa do código
| Arquivo/pasta | Função |
| --- | --- |
| index.html | Estrutura das telas e entrada do app |
| app.js | Lógica do treinador, aluno, treinos e integrações |
| estilo.css, layout-v2.css, spell-ui.css | Estilos e evolução visual |
| catalogo-treinos.js, importador-exercicios.js | Catálogo e importação |
| banco-exercicios/ | Base local de exercícios |
| reis-workout-library-seed.json | Modelos iniciais de treino |
| supabase/migrations/ | Histórico SQL; arquivo local não comprova aplicação remota |
| vercel.json | Configuração de hospedagem e cabeçalhos |
| demo-acesso-links.*, previa-aluno.*, previa-mudancas.html | Demonstrações e prévias, não evidência de produção |
| PLANEJAMENTO-FUTURO-MULTIPERSONAIS.md | Plano futuro e critérios do piloto |

## Decisões e resultados registrados
- Migração do Firebase para Supabase realizada no histórico. Não alterar o Firebase antigo.
- Primeiro acesso depende do mesmo e-mail cadastrado previamente pelo treinador; o usuário confirmou que conseguiu acessar.
- Rotinas do aluno exigiram correção na construção dos objetos JSON de `reis_get_app_data`; houve confirmação de funcionamento. Gravações de chat, ranking, grupos e convites também receberam correções.
- Finalização/cancelamento de treino passou a remover a sessão correta. Exclusão de fichas/modelos e desfazer passaram a salvar no banco, e a biblioteca vazia deixou de recriar modelos automaticamente.
- Convites de ranking usam colegas da mesma equipe, com conta ativa e liberação do treinador; não usam link de convite.
- Histórico registra confirmação do usuário para convites e botão de instalação. O comportamento de instalação depende do navegador; iOS usa instruções do Safari.
- Acessibilidade e backup foram publicados segundo a conversa de 18/11 e commit `9c9b3be`. A nota antiga de “ainda não publicado” ficou superada. Restauração completa de backup continua sem comprovação de teste ponta a ponta.
- Catálogo documentado com 864 exercícios em 12 grupos; disponibilizar o JSON não comprova sincronização no banco. A sincronização exige sessão autenticada do treinador e deve preservar registros existentes e instruções.
- Redesign visual e adaptações Spell UI constam no histórico Git. Manter a licença SPELL-UI-LICENSE.txt ao reutilizar os componentes.
- A conversa sobre Cooper registra sugestões de corrida presentes no app e revisão técnica: são rascunhos para o treinador adaptar; não tratar os paces derivados do Cooper como zonas fisiológicas individualmente validadas.

## Retrato local em 29/11/2026
- HEAD observado: `b28760a` (Adiciona calendário e comparação de treinos), também observado em origin/master após git fetch.
- As melhorias recentes de calendário e comparação de treinos já constam no GitHub. Há arquivos locais de prévia e planejamento não rastreados. Reconsultar Git antes de continuar.
- Este documento já tinha alterações locais; elas foram preservadas no conteúdo consolidado e na cópia histórica.
- Não houve consulta à produção nesta organização. HEAD local não comprova deploy, nem sincronização autenticada.

## Pendências e limites de validação
1. Reavaliar no código atual os achados da auditoria estática do commit `83b93ce`: possível XSS persistente em Reps/RPE no histórico e exposição de históricos completos a colegas pelo RPC do ranking. Não concluir que foram corrigidos nem que continuam exploráveis sem verificar.
2. Conferir a liberação de Cooper na projeção do aluno e o histórico remoto quando o próximo trabalho envolver esse fluxo.
3. SMTP: configuração foi registrada, mas entrega de e-mail não foi confirmada independentemente. Verificar logs quando necessário; não desativar confirmação como atalho.
4. Backup antigo de 17/11: não importado segundo o histórico; há divergências de e-mail e identificadores. Preservar vínculos Auth, comparar identidades e duplicatas antes de importar.
5. Não afirmar que os 17 modelos ou 864 exercícios estão hoje sincronizados apenas por registros históricos.
6. Verificar fluxos autenticados, restauração e aparelhos relevantes conforme a alteração; testes de sintaxe e prévias não equivalem a essas verificações.
7. Vários treinadores: isolamento, cadastro, cobrança e piloto continuam dependentes de implementação e validação específicas.

## Dados e publicação
Nunca registrar senhas, tokens privados ou chaves administrativas. Não pedir senha SMTP. Preservar treinos e modelos.
Antes de migrations, identificar ambiente, consultar esquema e histórico remoto: houve aplicações manuais pelo SQL Editor que podem não constar no histórico do CLI. O estado antigo de autenticação/permissões dos conectores não deve ser tomado como atual.
Antes de publicar, revisar somente os arquivos do pedido, confirmar o serviço e verificar o estado final no provedor.

## Manutenção desta base
Atualizar decisões e pendências quando houver resultados comprovados. Substituir notas superadas, evitando acumular versões contraditórias. Guardar detalhes históricos fora desta base.
Versão anterior integral: `C:/Users/otavi/OneDrive/Documentos/ReisPersonal/Materiais/docs/historico/CODEX-antes-2026-11-29.md`.
Fontes desta revisão: CODEX anterior, arquivos e Git locais, e conversas identificadas em `C:/Users/otavi/OneDrive/Documentos/ReisPersonal/Materiais/docs/CONVERSAS.md`. Não foi uma auditoria completa do aplicativo.

## Organização e arquivamento
- Índice versionado: [docs/organizacao/README.md](docs/organizacao/README.md).
- Conversas: [docs/organizacao/CONVERSAS.md](docs/organizacao/CONVERSAS.md); somente o índice, não a transcrição integral.
- Nome solicitado para a pasta base: ReisPersonal. Renomeação ainda pendente: Windows bloqueou a pasta em uso. Os caminhos atuais permanecem válidos.
