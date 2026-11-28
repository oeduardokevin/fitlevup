# FitLevup — Gamified Training, Nutrition and Body-Progress App

PWA for strength training, nutrition and body progress, gamified in the style of Duolingo/Gymrats: XP, coins, streaks and a social network between users, with a built-in AI coach.

## Features

- **Workouts**: exercise library, training plans and AI-assisted plan generation
- **Diet and nutrition**: meal logging (including by photo, with AI) and nutrition reports
- **Weigh-ins and body progress**: history by period, charts and comparisons between records
- **Gamification**: XP, coins, levels and daily streaks, with a reversible points economy (like/unlike, edit, delete)
- **Social network**: feed, likes and comments between users, with anti-abuse rules for points
- **AI coach**: workouts, diet, weekly reports and body-progress analysis, always with careful wording and no medical diagnosis
- **PWA**: installable, works offline with local data and syncs when back online

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Vanilla JavaScript, HTML, CSS: no framework, built for performance |
| Backend / Database | Supabase (Postgres, Auth, RLS) |
| AI | Serverless functions (Vercel) connected to an AI provider |
| Deploy | Vercel |

## Project structure

```
js/
  app.js, screens.js, ui.js    app core and navigation
  workouts.js, foods.js        training and nutrition
  gamification.js, economy.js  XP, coins and reward rules
  social.js                    feed and user interactions
  ai.js, ai-ui.js              AI coach integration
  supabaseClient.js, db.js     data access
css/               styles
assets/exercises/  exercise library (media and metadata)
api/               serverless AI functions (workouts, diet, reports, chat)
supabase/          schema, exercise library seed and security policies (RLS)
```

## Running locally

Works 100% locally with zero configuration: data stays on the device. For real login and sync across devices, set up a [Supabase](https://supabase.com) project:

```bash
cp .env.example .env.local   # fill in your Supabase project credentials
```

Run `supabase/schema.sql` in the Supabase SQL Editor to create the tables and security policies.

## Security

Access control is enforced with Row Level Security directly in Postgres. AI keys stay on the backend (serverless functions) and are never exposed to the frontend.

## License

Distributed under the MIT License. See [LICENSE](./LICENSE).

---

Built by **Eduardo Kevin** (oeduardokvn) · [Portfolio](https://oeduardokvn.vercel.app) · [GitHub](https://github.com/oeduardokevin) · [LinkedIn](https://www.linkedin.com/in/eduardo-kevin/)
