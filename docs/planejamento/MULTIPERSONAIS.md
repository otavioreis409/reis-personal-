# Planejamento futuro: Reis Personal para vários personais

**Status:** ideia para uma versão futura; ainda não implementada  
**Objetivo:** permitir que outros treinadores usem o app, cada um com sua própria rede de alunos e seus próprios dados.

## Visão

Transformar o Reis Personal em uma plataforma para vários personais. Cada treinador terá uma conta e uma área de gestão. Seus alunos, treinos, avaliações, mensagens, rankings e informações financeiras deverão ficar vinculados à rede daquele treinador.

## O que já existe

- O app já usa login e Supabase.
- A estrutura de contas já diferencia treinador e aluno.
- Os alunos são associados a um treinador no banco.
- Há verificações de acesso em funções do banco.

Esses pontos são uma base, mas ainda é necessário revisar e validar o cadastro de vários treinadores e o isolamento de todos os dados antes de oferecer o produto a outras pessoas.

## Etapas sugeridas

### 1. Definir o modelo do serviço

- Decidir se haverá teste grátis, assinatura ou planos por quantidade de alunos.
- Definir o que cada plano inclui e como funciona o cancelamento.
- Decidir se o cadastro de treinadores será aberto ou feito por convite durante o piloto.

**Decisões em aberto:** preço, planos, período de teste e forma de cobrança.

### 2. Revisar contas e separação dos dados

- Permitir mais de uma conta de treinador.
- Confirmar que cada aluno pertence a apenas uma rede, salvo se houver uma decisão explícita diferente.
- Revisar as regras do Supabase para alunos, treinos, avaliações, anamnese, mensagens, rankings, templates e informações financeiras.
- Confirmar que um treinador não consegue consultar nem alterar dados de outro, inclusive por chamadas diretas ao banco.
- Planejar como tratar os dados atuais do Reis Personal durante a transição.

**Critério para avançar:** o isolamento entre duas redes foi verificado em todos os fluxos relevantes.

### 3. Preparar entrada de novos treinadores

- Criar o fluxo de cadastro, confirmação de e-mail e recuperação de senha para treinadores.
- Criar o perfil profissional básico de cada treinador.
- Permitir que cada um convide ou cadastre seus alunos.
- Garantir que os links de acesso dos alunos identifiquem a rede correta.
- Tratar e-mails já usados, convites expirados e contas desativadas.

### 4. Adaptar a experiência do app

- Exibir o nome e, se desejado, a identidade visual do treinador.
- Deixar claro para o aluno quem é seu treinador.
- Manter os recursos existentes disponíveis dentro da rede correspondente.
- Rever textos e telas para que o produto não pareça exclusivo de um único personal.

### 5. Preparar cobrança e operação

- Implementar cobrança recorrente somente depois de validar o piloto e escolher o modelo comercial.
- Definir o que acontece com os dados e o acesso após atraso, cancelamento ou encerramento de conta.
- Preparar um canal e um processo básico de suporte.
- Revisar os termos de uso e as informações de privacidade para o serviço oferecido.

### 6. Fazer um piloto fechado

- Convidar alguns personais conhecidos para usar o app.
- Usar contas e alunos de teste antes de inserir dados reais.
- Observar cadastro, convite de alunos, criação de treinos, acesso do aluno e comunicação.
- Registrar dúvidas, falhas e pedidos comuns.
- Ajustar o produto antes de abrir novos cadastros ou iniciar cobranças.

## Checklist para considerar o piloto pronto

- [ ] Mais de um treinador consegue criar e acessar sua própria conta.
- [ ] Cada treinador vê somente seus alunos e dados.
- [ ] Cada aluno entra na rede do treinador correto.
- [ ] Treinos, avaliações, mensagens, rankings e dados financeiros respeitam a separação.
- [ ] Recuperação de senha e suporte básico funcionam.
- [ ] Existe um processo definido para desativação e cancelamento.
- [ ] O piloto foi concluído com feedback de personais convidados.

## Próximo passo quando a ideia for retomada

Fazer uma revisão técnica do cadastro de treinadores e das permissões do Supabase. Em seguida, escrever os critérios do piloto fechado e implementar o fluxo de múltiplas contas antes de anunciar ou cobrar pelo serviço.

## Observação

Este arquivo registra uma intenção futura. Não representa uma funcionalidade já pronta, uma garantia de segurança ou uma decisão final sobre preços e cobrança.
