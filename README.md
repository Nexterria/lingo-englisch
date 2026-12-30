# Lingo – Englisch lernen

English learning app in the style of short daily lessons: levels A1–C2,
topics, points, hearts and quests. Persian interface (default), optional
German switch, Persian explanations
after each answer. Single user, no login, no paid services. An optional AI chat (menu "KI")
only works when you add a free provider key; without one the app has no AI. Runs in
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

## Imported content

`pnpm content:import` downloads free word lists (openjam, CEFR-J,
EnglishCue, see [`content/SOURCES.md`](content/SOURCES.md)) and turns them
into exercises in `content/generated/` (not committed). It also reads
`content/grammar.csv` and builds grammar topic files for `/grammar`. Then
load everything with `pnpm db:setup`.

```bash
pnpm content:import                          # A1–C2, up to 60 words per topic
pnpm content:import --max-level B1           # only A1–B1
pnpm content:import --max-words-per-topic 120
pnpm content:import --refresh                # download again
```

Downloads are cached in `.cache/sources/`.

**Every lesson is a mix of five parts**, always in this order (shown as a
label above each exercise):

1. **Neue Wörter**: the 6 new words (meaning, listening, matching pairs).
2. **Grammatik**: forms of the words (plural, a/an, he/she/it, simple past,
   past participle, comparative, superlative) and building a sentence from
   its Persian translation. A
   form is only used if it is certain: irregular forms come from a table in
   `scripts/import/grammar.ts`, regular forms must also be in openjam's list.
3. **Lückentext**: the word missing in a sentence.
4. **Übersetzung**: whole sentences, English → Persian and back.
   With building sentences these are about 6 sentences per lesson. After
   checking, the whole sentence is read aloud.
5. **Rechtschreibung**: write the word from its meaning and after listening.

**Sentences you can use:** every sentence to build, translate or complete
uses only words you know by then (this lesson and all earlier ones), practises
a new word of the lesson, has a maximum length (A1 6 words, A2 8, B1 10, B2
and C1 14) and no grammar of a higher level. The sentences come from Tatoeba
(if you downloaded it), then from `content/data/ai-sentences.json`, then from
hand-written patterns that only fit certain words ("My leg hurts.", never "I
need a neck."). If none fits, the lesson has fewer exercises. A1 starts with
the most important words (need, want, go, …). `pnpm content:report` checks
all sentences and counts them by source.

**AI sentences (optional):** the file is part of the repository, so the
import never asks an AI. To fill gaps or after changing the word lists, set
a free AI key (`docs/KI_ANBIETER.md`) and run `pnpm content:sentences` (`--level A1`, `--limit 50`,
`--report`). It asks one lesson at a time, stops at the free limits and
continues there in the next run. Its sentences are checked by the rules above
and read a second time by the AI, but by no person: they stay "unverified".

**Answers that make sense:** when writing a word, every English word with
the same Persian meaning counts (انسان: person, human, individual). In gap
texts the wrong answers are of another word class, so only one answer fits
("six ___ on the bus": men, not handsome).

**Corrected meanings:** the free dictionary often lists a rare sense first
("pm" as post-mortem). `content/meaning-overrides.csv` fixes the part of
speech, meaning and example of such words; `content/excluded-words.csv` keeps
names, abbreviations and rude words out of the lessons (`lessons`) or out of
the app (`all`). `pnpm content:check-meanings --level B2` lets a free AI model
read the meanings a second time and writes hints to
`content/generated/meaning-suggestions-B2.jsonl`. It changes nothing: the
hints are often wrong, so copy only the good ones by hand.

**Hearts:** a wrong answer costs a heart, a correct one gives 10 points and
a heart back (up to 5). With 0 hearts you can keep learning.

Phrasal verbs, idioms, collocations and irregular verbs are spread over the
lessons of their level instead of having units of their own.

**Word hints:** in lessons, tips and the dictionary every English word is
underlined. Tap it (phone) or point at it (mouse) to see its Persian
meanings, English synonyms and pronunciation. Phrases such as "look for"
are recognised as a whole, forms such as "went" lead to "go".

**Translating sentences (optional):** download English–Persian sentence
pairs from Tatoeba once by hand: [tatoeba.org/downloads](https://tatoeba.org/en/downloads)
→ "Sentence pairs" → English → Persian. Save the `.tsv` file as
`content/sources/tatoeba-eng-pes.tsv` and run `pnpm content:import` again.
The lessons then use real sentences in the translation part. The app also has
a dictionary (`/words`, search, level and topic filters, pronunciation), a
grammar area (`/grammar`) and a sources page (`/sources`).

## Your own content

All lessons are in [`content/lessons.csv`](content/lessons.csv). Open it in
Excel, LibreOffice or Google Sheets (UTF-8). One row = one exercise:

| Column | Meaning |
|---|---|
| `course` | Course name, e.g. `Englisch` |
| `level` | `A1`, `A2`, `B1`, `B2`, `C1` or `C2` |
| `unit` | Topic, e.g. `Begrüßung & Menschen` |
| `unit_description` | Short description of the topic |
| `unit_icon` | Optional short icon marker for the topic |
| `lesson` | Lesson name inside the topic |
| `type` | `TRANSLATE`: translate the sentence in `question` by building `answer` from word tiles (English → Persian or Persian → English); `wrong_1…3` add extra tiles. `SELECT`: choose an English answer (read aloud). `ASSIST`: choose a translation. `ORDER`: build the English sentence from tiles. `TYPE`: type an English answer (`&#124;` separates accepted alternatives). `MATCH`: match 4–5 English/Persian pairs encoded as `en=fa;en=fa;…`. `LISTEN`: listen, then choose an answer. `LISTEN_TYPE`: listen and type the answer |
| `question` | The question or the English sentence |
| `answer` | The correct answer. With a picture: `apple&#124;/img/apple.svg`; with audio: `apple&#124;&#124;https://…/apple.mp3` |
| `wrong_1` … `wrong_3` | Wrong answers (required for `SELECT`, `ASSIST`, and `LISTEN`; optional for `ORDER`, `TYPE`, `MATCH`, and `LISTEN_TYPE`) |
| `explanation_fa` | Explanation in Persian, shown after checking |
| `part` | Optional: `vocabulary`, `grammar`, `gap`, `translation` or `spelling`. Empty: guessed from the type (`TRANSLATE` → translation, `TYPE` → spelling, `___` in the question → gap, `ORDER` → grammar) |
| `source` | Optional: key of the source (see `lib/sources.ts`), default `own` |
| `original_id` | Optional: id of the item in its source |
| `status` | Optional: `verified` marks a row you checked yourself (only for `own` rows) |

Units are sorted by level, rows keep their order. Answers are shuffled.
Pictures go into `public/img/`. Sources for vocabulary and sentences:
[`content/SOURCES.md`](content/SOURCES.md).

Load the file into the database. Your progress (finished exercises,
reviews, points, streak) is kept; only exercises whose text changed start
again. A lesson you finished stays finished, even if new exercises were
added to it. The app also remembers the lesson you worked on last: the
start page opens the learning path scrolled to it, also after an update. To start from zero: `pnpm db:seed --reset`.

Every seed also writes the progress to `backups/progress-latest.json`
(plus the 10 newest dated copies). If the database is empty, for example
after a new clone, on another computer or after `docker compose down -v`,
the seed loads the progress from that file. `pnpm progress:backup` only
writes the file. `--reset` deletes `progress-latest.json`; the dated copies
stay, so you can copy one back to `progress-latest.json` if needed.

```bash
pnpm db:seed
```

If a row is wrong, nothing is changed and the line number is shown. Small
changes can also be made in the browser under `/admin`.

## Commands

| Command | Purpose |
|---|---|
| `pnpm dev` | Start the app on port 3000 |
| `pnpm content:import` | Download free word lists and prepare grammar files in `content/generated/` |
| `pnpm content:sentences` | Optional: let a free AI model write missing sentences |
| `pnpm content:report` | Check the sentences of the lessons, count them by source |
| `pnpm content:check-meanings` | Optional: let a free AI model look for wrong meanings (hints only) |
| `pnpm db:setup` | Create tables and load `content/lessons.csv` plus `content/generated/` |
| `pnpm db:seed` | Reload content, keeps your progress (`--reset` deletes it) |
| `pnpm progress:backup` | Save your progress to `backups/progress-latest.json` |
| `pnpm db:studio` | Look into the database |
| `pnpm test` | Run unit tests |

## Docker (Raspberry Pi or any PC)

Needs a Raspberry Pi 4 or 5 with 64-bit Raspberry Pi OS (4 GB RAM or more),
or any PC with Docker. The database runs in its own container; its data
stays in a Docker volume.

1. Install Docker: `curl -fsSL https://get.docker.com | sh`, then
   `sudo usermod -aG docker $USER` and log in again.
2. Get the code: `git clone git@github.com:Nexterria/lingo-englisch.git && cd lingo-englisch`
3. Create the settings file and a random database password:
   ```bash
   cp .env.docker.example .env.docker
   sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 16)/" .env.docker
   ```
4. Create tables and load the content (downloads the word lists):
   `docker compose --env-file .env.docker run --rm setup`
5. Start the app: `docker compose --env-file .env.docker up -d --build`
6. Open `http://<IP of the Pi>:3000` (IP: `hostname -I`).

Update after a `git pull`: repeat step 4 (it rebuilds and reloads the
content and keeps your progress), then step 5. The progress backup is in
`~/lingo-backups/` on the Pi (outside the project folder, set another one
with `LINGO_BACKUP_DIR` in `.env.docker`), so it survives a new clone too.
Never use `docker compose down -v`: it deletes the database. Logs:
`docker compose --env-file .env.docker logs -f app`.

## Database on an SSD, backups

The database stays in the Docker volume `lingo_db-data` unless you set
`LINGO_DB_DIR` in `.env.docker` (for example `/mnt/ssd/lingo/postgres`).
Moving it, preparing the second NVMe and daily backups are described step
by step in [`docs/ssd-datenbank.md`](docs/ssd-datenbank.md).

- `scripts/db-backup.sh`: dump of the whole database (content and
  progress) to `LINGO_DB_BACKUP_DIR`, keeps the 14 newest.
- `scripts/db-restore.sh <file>`: restores a dump (asks first, saves the
  current state before).

## Where content comes from, review status

Every exercise and dictionary word stores its source (table
`content_sources`: name, link, license, commercial use), the id in the
source, the import date and a review status:

| Status | Meaning |
|---|---|
| `unverified` | imported, not checked by a person (default) |
| `needs_review` | an automatic check failed (duplicate, same answer twice, unknown English word …) |
| `verified` | checked by a person (`status` column in `content/lessons.csv`) |

`pnpm db:seed` prints the numbers and writes the list of exercises that
need a review to `content/generated/validation-report.json`.
`LESSON_MIN_STATUS` in `.env.docker` sets what appears in lessons: `all`
(default), `unverified` (hides `needs_review`) or `verified` (only checked
content). Content that the importer makes from rules or patterns (sources
`lingo-grammar`, `lingo-pattern`) is never marked `verified` on its own.

## Daily mission, review, missions, games, city

- **Tagesmission** (`/learn`): one button for about 10 minutes: review, a new
  lesson, then use your English.
- **Review** (`/review`): every learned word comes back after 1, 6 and then
  more and more days, first to recognise, later to hear and to write. A wrong
  card comes again at the end of the round.
- **Your mistakes:** corrections from the chat and the missions become review
  exercises from the next day on. For this, the AI provider reads your chat
  messages a second time.
- **Missionen** (`/missions`): the AI plays the other person (café, doctor,
  flat …); you win by reaching the goals in English. Needs an AI key.
- **Spiele** (`/games`): 60-second blitz, listening duel and one boss per
  topic, with your own words.
- **Meine Stadt** (`/city`): grows with every word you really kept (review
  interval of 15 days or more).

## Practice, situations, notebooks, statistics

- **Üben** (`/practice`): reading, listening, speaking and grammar. Works
  without AI. Every answer is kept in `exercise_attempts`.
- **Situationen** (`/situations`): branching dialogues, checked without AI.
- **Hefte** (`/notebook`): own words, mistakes, diary, word families, phrases.
- **Statistik** (`/stats`): only saved results.
- Speech recognition and recording need https (browser rule). Without it the
  learner compares and decides.
- The texts in `content/practice/` were written by an AI and are marked
  `unverified`. See `docs/CONTENT_STRATEGY.md`.

Tables are updated by `scripts/migrate.ts` (part of `pnpm db:setup`), not by
`drizzle-kit push`. More in `docs/`.

## Vocabulary quiz and AI chat

- **Vokabel-Quiz** (`/vocab`): rounds of 10 words only, chosen by level or
  from your own review words. Meaning, English word, listening, spelling and
  a matching exercise. No hearts are lost; wrong words go into the review.
- **KI** (`/chat`, optional): a chat with four modes (talk, correct,
  translate, ask). Eleven free providers are tried in order
  (keys, links and limits: [`docs/KI_ANBIETER.md`](docs/KI_ANBIETER.md)),
  optionally a local Ollama; when one reaches its limit or fails, the next
  answers. `pnpm ai:check` shows which ones work. Set the keys in `.env.docker` (see
  `.env.docker.example`), then `docker compose --env-file .env.docker up -d`.
  Messages go to the provider and free plans may use them for training.
  The app has no login: everyone in your home network can use the chat, so
  never forward the port in your router.

## Notes

- UI texts: [`lib/i18n/fa.ts`](lib/i18n/fa.ts) (Persian, default) and
  [`lib/i18n/de.ts`](lib/i18n/de.ts). German interface: set
  `NEXT_PUBLIC_UI_LANG="de"` in `.env` and restart.
- The database runs only inside the Codespace (`.devcontainer/docker-compose.yml`).
  Its password is a fixed local default, not a secret. Do not expose the app
  publicly: there is no login, and `/admin` can change all content.
- Pronunciation: one voice everywhere, the most natural female English voice
  of the device (browser speech, no AI service). Change it under `/settings`.
  More natural voices: Edge ("Natural" voices) or on iPhone under Settings →
  Accessibility → Spoken Content → Voices (English, "Enhanced"/"Premium").
- Font: Vazirmatn (SIL Open Font License), loaded from the npm package, no CDN.
- `/review` contains spaced-repetition cards, `/settings` contains the daily XP
  goal and listening preference, `/quests` shows the 14-day activity chart
  and streak, and `/grammar` shows CEFR-grouped grammar topics with examples.
- Grammar tips are loaded from [`content/tips.csv`](content/tips.csv) by
  `pnpm db:setup`; the learning path shows matching tips in each unit banner.
- Lingo can be installed as a PWA. Service workers require HTTPS or localhost;
  for Raspberry Pi access over Tailscale, run `tailscale serve 3000` and install
  the app from the resulting HTTPS URL. Direct access through `http://<IP>:3000`
  does not support service-worker installation.
