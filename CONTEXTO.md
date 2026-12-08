# Contexto — App personal trainer

## O que é

Aplicativo web de treinamento para treinador e alunos. O código atual veio do repositório `otavioreis409/reis-personal-`.

## Estado atual

- Em produção pelo Vercel; `master` atualizado até o commit `1afd6d8` (2026-12-07).
- Polimentos publicados: busca no seletor de alunos, prioridade visual para “Adaptar”, foco de teclado em “Iniciar treino”, remoção de rótulos redundantes, pareamento seguro de sessões e troca reutilizável de exercícios no editor do treinador.
- Suíte automatizada: 27/27. Busca de equipamento/movimento usa texto do nome, pois o catálogo não tem esses campos estruturados.
- Compartilhamento publicado: imagem do treino preserva a identidade preta e amarela, com até três destaques apoiados nos dados registrados; Story e Feed continuam disponíveis.

## Como rodar

```bash
# Abra `index.html` em um navegador. Integrações autenticadas dependem da configuração do Supabase.
```

## Estrutura

- HTML, CSS e JavaScript sem etapa de compilação; Supabase para dados e autenticação.
- `app.js` e `index.html` formam a aplicação principal; `supabase/migrations/` contém migrations locais.
- O aluno tem Treino e Chat em destaque no celular; na tela inicial, a ficha de hoje aparece antes do resumo semanal. O treinador abre primeiro a biblioteca de modelos.
- A biblioteca inclui dois programas de referência de cinco dias. Revise e adapte cada programa antes de aplicá-lo.
- Rascunhos do editor ficam no navegador. O chat é assíncrono e não confirma leitura.

## O que a outra IA precisa saber

- O indicador do treinador mostra salvamento em andamento, concluído ou com falha.
- Leia `CODEX.md` para limites de validação, especialmente ranking e estado remoto do Supabase.
