# FitLevup — App de Treino, Dieta e Evolução Corporal Gamificado

PWA de musculação, dieta e evolução corporal com gamificação no estilo Duolingo/Gymrats: sistema de XP, moedas, ofensivas (streaks) e rede social entre usuários, com um coach de IA integrado.

## Funcionalidades

- **Treinos** — biblioteca de exercícios, planos de treino e geração assistida por IA
- **Dieta e nutrição** — registro de refeições (inclusive por foto, com IA), relatório nutricional
- **Pesagem e evolução corporal** — histórico por período, gráficos e comparação entre registros
- **Gamificação** — XP, moedas, níveis e ofensivas diárias, com economia de pontos reversível (curtir/descurtir, editar, excluir)
- **Rede social** — feed, curtidas e comentários entre usuários, com anti-abuso de pontuação
- **Coach de IA** — treino, dieta, relatórios semanais e análise de evolução corporal via IA, sempre com linguagem cautelosa e sem diagnóstico médico
- **PWA** — instalável, funciona offline com dados locais e sincroniza ao conectar

## Stack técnica

| Camada | Tecnologia |
|---|---|
| Frontend | JavaScript (vanilla), HTML, CSS — sem framework, foco em performance |
| Backend / Banco de dados | Supabase (Postgres, Auth, RLS) |
| IA | Funções serverless (Vercel) integradas a um provedor de IA |
| Deploy | Vercel |

## Estrutura do projeto

```
js/
  app.js, screens.js, ui.js   núcleo da aplicação e navegação
  workouts.js, foods.js        treino e nutrição
  gamification.js, economy.js  XP, moedas e regras de recompensa
  social.js                    feed e interações entre usuários
  ai.js, ai-ui.js              integração com o coach de IA
  supabaseClient.js, db.js     acesso a dados
css/            estilos
assets/exercises/  biblioteca de exercícios (mídia e metadados)
api/            funções serverless de IA (treino, dieta, relatórios, chat)
supabase/       schema, seed da biblioteca de exercícios e políticas de segurança (RLS)
```

## Rodando localmente

Funciona 100% localmente sem nenhuma configuração — os dados ficam no próprio dispositivo. Para login real e sincronização entre dispositivos, configure um projeto [Supabase](https://supabase.com):

```bash
cp .env.example .env.local   # preencha com as credenciais do seu projeto Supabase
```

Rode `supabase/schema.sql` no SQL Editor do Supabase para criar as tabelas e as políticas de segurança.

## Segurança

Controle de acesso via Row Level Security diretamente no banco de dados Postgres. Chaves de IA ficam restritas ao backend (funções serverless), nunca expostas no frontend.

## Licença

Distribuído sob a licença MIT. Veja [LICENSE](./LICENSE).

---

Desenvolvido por **Eduardo Kevin** — [GitHub](https://github.com/oeduardokevin)
