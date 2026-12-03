# Lingo – Englisch lernen

English learning app in the style of short daily lessons: levels A1–C2,
topics, points, hearts and quests. German interface, Persian explanations
after each answer. Single user, no login, no AI, no paid services. Runs in
GitHub Codespaces, so nothing has to be installed.

Based on [sanidhyy/duolingo-clone](https://github.com/sanidhyy/duolingo-clone)
(MIT). Not affiliated with Duolingo.

## Start (GitHub Codespaces)

1. On the repository page: **Code → Codespaces → Create codespace on main**.
2. Wait until the setup has finished (first start: a few minutes). It installs
   the packages, creates the tables and loads the course.
3. The app opens automatically on port 3000. If not: tab **Ports** → port
   3000 → open in browser.

Afterwards, starting the Codespace again is enough. The app starts with `pnpm dev`.

## Your own content

All lessons are in [`content/lessons.csv`](content/lessons.csv). Open it in
Excel, LibreOffice or Google Sheets (UTF-8). One row = one exercise:

| Column | Meaning |
|---|---|
| `course` | Course name, e.g. `Englisch` |
| `level` | `A1`, `A2`, `B1`, `B2`, `C1` or `C2` |
| `unit` | Topic, e.g. `Begrüßung & Menschen` |
| `unit_description` | Short description of the topic |
| `lesson` | Lesson name inside the topic |
| `type` | `SELECT`: question + English answers (read aloud). `ASSIST`: English sentence + its meaning as answers |
| `question` | The question or the English sentence |
| `answer` | The correct answer. With a picture: `apple\|/img/apple.svg` |
| `wrong_1` … `wrong_3` | Wrong answers (at least one) |
| `explanation_fa` | Explanation in Persian, shown after checking |

Units are sorted by level, rows keep their order. Answers are shuffled.
Pictures go into `public/img/`. Sources for vocabulary and sentences:
[`content/SOURCES.md`](content/SOURCES.md).

Load the file into the database (**deletes progress**):

```bash
pnpm db:seed
```

If a row is wrong, nothing is changed and the line number is shown. Small
changes can also be made in the browser under `/admin`.

## Commands

| Command | Purpose |
|---|---|
| `pnpm dev` | Start the app on port 3000 |
| `pnpm db:setup` | Create tables and load `content/lessons.csv` |
| `pnpm db:seed` | Reload content only (resets progress) |
| `pnpm db:studio` | Look into the database |

## Notes

- UI texts: [`lib/i18n/de.ts`](lib/i18n/de.ts) (German, default) and
  [`lib/i18n/fa.ts`](lib/i18n/fa.ts). Persian interface: set
  `NEXT_PUBLIC_UI_LANG="fa"` in `.env` and restart.
- The database runs only inside the Codespace (`.devcontainer/docker-compose.yml`).
  Its password is a fixed local default, not a secret. Do not expose the app
  publicly: there is no login, and `/admin` can change all content.
- Font: Vazirmatn (SIL Open Font License), loaded from the npm package, no CDN.
