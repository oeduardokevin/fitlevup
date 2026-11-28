# Strivon — Licenças e fontes dos GIFs de exercícios

Este arquivo registra a procedência e a licença de **todo** GIF/animação de exercício
embarcado no app. Regra do projeto: **só entra arquivo com licença claramente livre**
(domínio público, Unlicense, CC0, ou Creative Commons compatível com atribuição).
Na dúvida sobre a licença → **não usar**; o exercício fica com `placeholder.gif`.

## Estado atual

Todos os exercícios da biblioteca padrão (`js/exerciseLibrary.js`) têm um GIF local
em `assets/exercises/gifs/<grupo>/<exercise-key>.gif`, derivado das imagens livres
do projeto `yuhonas/free-exercise-db`.

- `gif_status = available` para os 51 exercícios da biblioteca padrão.
- Fonte/licença dos arquivos embarcados: `The Unlicense / Public Domain`.
- Autor/crédito: `yuhonas/free-exercise-db`.
- URL de origem registrada no catálogo: `https://github.com/yuhonas/free-exercise-db`.
- Não exige atribuição no app.
- O app **continua seguro** para exercícios desconhecidos: mostra `placeholder.gif` + passo a passo genérico.

## Fontes livres recomendadas para popular depois

Estas fontes têm licença claramente permitida. Para usar, baixe os arquivos para a pasta
do grupo muscular correspondente e registre cada um na tabela abaixo.

| Fonte | Licença | URL | Observação |
|---|---|---|---|
| free-exercise-db (yuhonas) | The Unlicense (domínio público) | https://github.com/yuhonas/free-exercise-db | Imagens de exercícios em domínio público. Sem exigência de atribuição. |
| wger Workout Manager (dados de exercícios) | CC-BY-SA 4.0 | https://github.com/wger-project/wger | Exige atribuição + mesma licença ao redistribuir. |
| Wikimedia Commons (categoria Exercises) | varia (CC0/CC-BY/CC-BY-SA) | https://commons.wikimedia.org | Verificar a licença **de cada arquivo** individualmente. |

> **Nunca** baixar GIFs de sites pagos, apps fitness comerciais, YouTube, Instagram,
> TikTok ou Pinterest, nem imagens sem licença clara.

## Como adicionar um GIF licenciado

1. Coloque o arquivo em `assets/exercises/gifs/<grupo>/<exercise-key>.gif`
   (ex.: `assets/exercises/gifs/peito/supino-reto.gif`).
2. Em `js/exerciseLibrary.js`, na entrada do exercício, adicione:
   ```js
   gif: 'peito/supino-reto.gif',
   lic: {
     license: 'The Unlicense',
     source_url: 'https://github.com/yuhonas/free-exercise-db',
     author: 'yuhonas',
     requires_attribution: false
   }
   ```
   Isso muda automaticamente `gif_status` para `available`.
3. Registre o arquivo na tabela de metadados abaixo.
4. Se a licença exigir atribuição, o crédito deve aparecer no app (modal do exercício).

## Metadados dos GIFs embarcados

Os 51 arquivos sob `assets/exercises/gifs/<grupo>/` foram criados a partir de pares
de imagens JPG do repositório `yuhonas/free-exercise-db`, que declara licença
Unlicense/domínio público. O mapeamento exato entre exercício do app e exercício
fonte fica em `assets/exercises/SOURCE_MAP.json`. O seed idempotente do banco fica
em `supabase/exercise_library_seed.sql` e grava os metadados de cada exercício em
`public.exercise_library`.

| Arquivo | Exercício | Fonte | URL original | Licença | Autor/crédito | Exige atribuição | Data de acesso |
|---|---|---|---|---|---|---|---|
| `assets/exercises/gifs/*/*.gif` | 51 exercícios da biblioteca padrão | `yuhonas/free-exercise-db` | `https://github.com/yuhonas/free-exercise-db` | The Unlicense / Public Domain | yuhonas/free-exercise-db | Não | 2026-06-28 |

## Banco de dados

A tabela `exercise_library` (ver `supabase/schema.sql`) tem os campos:
`gif_url`, `gif_status` (`available` / `missing` / `placeholder` / `needs_review`),
`gif_license`, `gif_source_url`, `gif_author`, `gif_requires_attribution`.
Use `EXLIB.getExercisesMissingGif()` (frontend) ou um filtro `gif_status != 'available'`
para listar o que ainda falta cobrir.
