# 日本語学習 · Japanese Study Hub

A structured Japanese learning website that covers JLPT N1–N5, the full 五十音
chart, 漢字 ⇄ 仮名 comparison, and a tagged vocabulary bank with filters for
category and part of speech.

> Built with **React + TypeScript + Vite + Tailwind CSS**.

## Features

- **JLPT N5 → N1 pathway** with per-level goals, kanji counts, and vocabulary mix.
- **Full 五十音図** including 清音, 濁音・半濁音, and 拗音 (yōon). Toggle
  between 平仮名 / 片仮名 / both. Click any kana to hear a demo voice
  (Web Speech API, uses your browser's built-in Japanese ja-JP voice — no API
  keys required).
- **漢字 ⇄ 五十音 comparison** page showing every kanji alongside its
  hiragana and katakana readings, rōmaji, English + Chinese meaning, level tag
  and play-audio button.
- **Vocabulary bank** with rich filters:
  - JLPT level (N1–N5, multi-select)
  - Category (greetings, numbers, time, family, food, travel, colors, body,
    nature, work, school, emotions, technology, daily life, society, culture,
    abstract)
  - Part of speech: **noun** (名詞), **verb** (動詞), **i-adjective** (い形容詞),
    **na-adjective** (な形容詞), **adverb** (副詞), **pronoun** (代名詞),
    **particle** (助詞), **conjunction** (接続詞), **interjection** (感動詞),
    **position word** (位置詞), **proverb** (ことわざ), and **expression** (表現)
  - Keyword search across kanji, readings, rōmaji, and meaning (EN/中文)
- **Sample phrases** with tap-to-hear Japanese audio.

## Quick start

```bash
cd app
npm install
npm run dev    # http://localhost:5173
```

Other scripts:

```bash
npm run build    # type-check + production build to app/dist
npm run preview  # serve the production build locally
npm run lint     # eslint
```

## One-click start on Windows

From the repo root, double-click `start.bat` (or run it from a terminal):

```cmd
start.bat           :: install deps (first run) and launch the dev server
start.bat preview   :: production build + preview server
start.bat build     :: production build only (output in app\dist)
```

The script checks for Node.js, runs `npm install` if needed, and starts Vite
on `0.0.0.0:5173` so the site is reachable at
`http://test.gigxmatch.com:5173/` (and `http://localhost:5173/` on the
host machine).

## Hosting on a custom domain (e.g. `test.gigxmatch.com:5173`)

The Vite dev and preview servers are already configured to bind to `0.0.0.0:5173`
and to accept the host `test.gigxmatch.com` (see `app/vite.config.ts`).

1. Point a DNS **A record** for `test.gigxmatch.com` at the public IP of the
   machine that will run the server.
2. Open port `5173/tcp` in your firewall / security group.
3. Start the server on that machine:

   ```bash
   cd app
   npm install
   npm run dev -- --host 0.0.0.0     # or: npm run build && npm run preview
   ```

4. Visit `http://test.gigxmatch.com:5173/`.

### Notes

- Vite ≥ 4 blocks unknown hosts by default — the `server.allowedHosts` /
  `preview.allowedHosts` entries in `vite.config.ts` whitelist
  `test.gigxmatch.com` and anything under `*.gigxmatch.com`.
- HMR (hot reload) is configured to talk back to `test.gigxmatch.com:5173`. If
  you terminate TLS at a reverse proxy in front of the dev server, change
  `hmr.protocol` to `wss` and `hmr.clientPort` to the public HTTPS port.
- For a production deployment behind HTTPS (`https://test.gigxmatch.com`),
  prefer `npm run build` and serve `app/dist/` with nginx/Caddy/Cloudflare
  Pages, or run `npm run preview` behind a reverse proxy.

## Project layout

```
app/
├── index.html
├── src/
│   ├── main.tsx                # entry point
│   ├── App.tsx                 # router (/, /gojuon, /kanji, /vocab, /levels)
│   ├── index.css               # Tailwind layers + global styles
│   ├── components/
│   │   ├── Layout.tsx          # header, nav, footer
│   │   └── SpeakButton.tsx     # ▶ audio button (Web Speech API)
│   ├── lib/
│   │   ├── tts.ts              # Japanese TTS helpers
│   │   └── kana.ts             # hiragana ↔ katakana conversion
│   ├── pages/
│   │   ├── Home.tsx            # hero + level roadmap + feature cards
│   │   ├── Gojuon.tsx          # 五十音 chart (seion/dakuten/yōon)
│   │   ├── Kanji.tsx           # 漢字 ⇄ 仮名 comparison table
│   │   ├── Vocabulary.tsx      # filterable vocabulary bank
│   │   └── Levels.tsx          # JLPT N5→N1 roadmap
│   └── data/
│       ├── gojuon.ts           # hiragana/katakana/romaji for all kana
│       └── vocabulary.ts       # curated JLPT-tagged vocabulary bank
├── tailwind.config.js
├── postcss.config.js
└── vite.config.ts
```

## Extending the vocabulary bank

New words are plain TypeScript objects in `app/src/data/vocabulary.ts`. Each
entry follows the `VocabEntry` interface:

```ts
{
  id: 'n3-42',
  kanji: '経験',
  hiragana: 'けいけん',
  katakana: 'ケイケン',      // optional — auto-derived if omitted
  romaji: 'keiken',
  meaningEn: 'experience',
  meaningZh: '经验',
  pos: 'noun',               // see PartOfSpeech type
  category: 'abstract',      // see Category type
  level: 'N3',
  example: {                 // optional — enables example sentence UI
    jp: '新しい仕事の経験を積む。',
    reading: 'あたらしいしごとのけいけんをつむ。',
    en: 'To gain experience in a new job.',
    zh: '积累新工作的经验。',
  },
}
```

Add new categories or parts of speech by extending the `Category` /
`PartOfSpeech` union types and the `*_LABELS` maps in the same file — the
filter UI picks them up automatically.

## Audio / demo voice

The site uses the browser's native **Web Speech Synthesis API** with the
`ja-JP` voice. No network request is made. Voice availability depends on the
operating system and browser:

- macOS / iOS: Kyoko (ja-JP) ships by default.
- Windows: Haruka / Ayumi (ja-JP) ships with Windows 10/11.
- Most Chromium browsers expose Google's Japanese voice.

If no Japanese voice is installed the button stays disabled, and the site
falls back gracefully.

## License

MIT — free for personal learning, teaching, and remixing.
