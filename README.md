# Reis Personal

Aplicativo web para treinador e alunos. O projeto usa HTML, CSS e JavaScript sem etapa de compilação: abra `index.html` para iniciar a interface.

## Estrutura

```text
Aplicativo/
├── index.html                 entrada do site
├── app.js                     funcionalidades do treinador e do aluno
├── estilo.css                 estilos principais
├── layout-v2.css              layout atual
├── spell-ui.css               componentes visuais adaptados
├── catalogo-treinos.js        catálogo de treinos
├── importador-exercicios.js   leitura/importação de exercícios
├── banco-exercicios/          catálogo local em JSON
├── reis-workout-library-seed.json
├── supabase/                  configuração e migrations SQL
├── docs/
│   ├── organizacao/           índices e orientações
│   ├── planejamento/          planos futuros
│   └── previews/              demonstrações locais
├── CODEX.md                   contexto e decisões do projeto
├── SPELL-UI-LICENSE.txt       licença dos componentes adaptados
└── vercel.json                configuração da hospedagem
```

Os arquivos do site ficam na raiz porque `index.html` e os scripts carregam esses caminhos diretamente. Mover esses arquivos exige atualizar as referências do aplicativo e da hospedagem.

## Documentação

- [Contexto e decisões](CODEX.md)
- [Índice das conversas](docs/organizacao/CONVERSAS.md)
- [Mapa da pasta de projeto](docs/organizacao/README.md)
- [Prévias e demonstrações](docs/previews/README.md)
- [Planejamento para vários personais](docs/planejamento/README.md)

As páginas em `docs/previews/` são experimentos locais, não a versão publicada. Migrations locais descrevem alterações propostas ao banco; não comprovam que foram aplicadas no Supabase.
