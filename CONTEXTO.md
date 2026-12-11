# Contexto — App personal trainer

## O que é

Aplicativo web de treinamento para treinador e alunos. O código atual veio do repositório `otavioreis409/reis-personal-`.

## Estado atual

- **Identidade do treinador**: Clube contemporâneo; azul petróleo, superfícies claras e cobre em destaques. Layout para navegação, pendências, alunos e treinos.
- **Interface do treinador**: biblioteca e editor com aplicação em destaque, menos ações repetidas, layout responsivo.
- **Modo treinador**: aplicar modelos pela biblioteca, enviar modelo em edição para seleção de alunos, montar/editar ficha individual do zero com "Aplicar treino ao aluno" para revisar e liberar.
- **Finalização do treino**: ação fixa durante a sessão, confirmação dentro do app e feedback ao salvar.
- **Progressão de carga**: o treino do aluno sugere a carga da próxima sessão por double progression (+2,5 kg quando bate o topo da faixa) e mostra o motivo no cartão; a carga prescrita pelo treinador não é sobrescrita.
- **Produção (monolítico)**: `app.js` + `training-planner.js` no Vercel.
- **Realtime Supabase**: migrations aplicadas. Inicialização dos canais após login manual corrigida. Chat/ficha e treino ativo sincronizam sem recarga.
- **Testes**: 48/48 passando (training-planner, student-progress, share-image, catalogo-5-dias, progressao); `node --check app.js` passa.
- **Editor de treinos (P0/P1)**: Empty states ilustrados, toast/status bar, 5 presets de séries, volume por grupo muscular em sidebar (220px), cards redesign, busca modal com chips, aba "Histórico do aluno", RIR removido do aluno, action bar estático, breakpoint 768px.
- **Polimentos**: busca no seletor de alunos, prioridade visual "Adaptar", foco teclado "Iniciar treino", rótulos removidos, pareamento seguro, troca reutilizável de exercícios.
- **Compartilhamento**: imagem preserva identidade, até 3 destaques baseados em dados; Story/Feed disponíveis.
- **Login e tema do aluno**: corrigida a recursão entre `view()` e `viewA()` que causava “Maximum call stack size exceeded”; cores globais claras agora ficam limitadas ao treinador, preservando a paleta escura do aluno.

## Como rodar

```bash
npm run dev
# Acesse http://localhost:3000. Não abra index.html diretamente como arquivo.
```

## Estrutura

- **Produção (monolítico)**: `app.js`, `training-planner.js`, `index.html` formam a entrada completa. `supabase/migrations/` contém migrations.
- **Aluno**: Treino e Chat em destaque no celular; ficha de hoje antes do resumo semanal.
- **Treinador**: abre na biblioteca de modelos.
- **Biblioteca**: dois programas de referência de 5 dias. Revise antes de aplicar.
- **Rascunhos** do editor ficam no navegador. Chat é assíncrono sem confirmação de leitura.

## O que a outra IA precisa saber

- Indicador do treinador mostra salvamento (andamento/concluído/falha).
- Leia `CODEX.md` para limites de validação (ranking, estado remoto Supabase).
- **Arquitetura monolítica**: Produção usa `app.js` + `training-planner.js`. Versão modular (`src/`) foi removida.
- `training-planner.js` na raiz para compatibilidade com testes unitários.
