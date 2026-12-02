# badge-md

[![CI](https://github.com/isatimur/badge-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/badge-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/badge-md)](https://github.com/isatimur/badge-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-121211)](https://isatimur.github.io/badge-md/)

Turn your attendee list into name badges people can read across the room.

![Two badges in the bold theme: Ines Albuquerque over a red speaker band, and Bartholomew Fitzgerald-Ashcombe over a blue attendee band](site/shots/bold.jpg)

badge-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/badge-md/

## What it does

- Reads a CSV of attendees: name, pronouns, role, company, and any column you choose.
- Prints badges at 4 × 3 in, A6, 3 × 4 in portrait or ID-card size, on A4 or US Letter sheets with crop marks.
- Makes double-sided sheets for "flip on long edge", or fold-over badges with the back on top.
- Fits each name on one or two lines and never prints it under 24 pt.
- Colours each role band and checks the label for WCAG AA contrast.
- Adds an optional contact QR (vCard) per person.
- Ships five themes, each with its own type and layout.
- Escapes all user text. Arabic and Hebrew run right to left; every script gets a matching font.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/badge-md
/plugin install badge-md@badge-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/badge-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/badge-md render event.json --csv people.csv --out badges.html
```

## Ask your agent

> Make name badges for Northlight Summit from guests.csv. Porto, 14 to 15 May. Double-sided, with the Wi-Fi on the back.

The skill will:

1. Ask for the details it does not have yet.
2. Write a small event JSON next to your CSV.
3. Validate it, and warn you about names too long to read.
4. Show your own names in three themes, so you can pick one.
5. Render the sheets and open them for you to print.

The skill never invents people, titles or pronouns.

## Themes

| | |
| --- | --- |
| ![Bold theme: black masthead and a red speaker band](site/shots/bold.jpg) **bold**: loud and clear | ![Swiss theme: hairline rules and a red bar](site/shots/swiss.jpg) **swiss**: calm and exact |
| ![Neon theme: dark dot grid and a cyan band](site/shots/neon.jpg) **neon**: for hackathons | ![Symposium theme: centred navy serif](site/shots/symposium.jpg) **symposium**: formal and quiet |
| ![Meetup theme: Hi, I'm on a green badge](site/shots/meetup.jpg) **meetup**: warm and easy | |

More in [skills/badge-md/references/themes.md](skills/badge-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/badge-md.mjs <command>`.

```text
badge-md validate <event.json> [--csv people.csv]
badge-md render   <event.json> [--csv people.csv] [--theme bold|swiss|neon|symposium|meetup]
                  [--size 4x3|a6|3x4|cr80] [--sheet a4|letter|none] [--sides single|duplex|fold] [--out badges.html]
badge-md preview  <event.json> [--themes a,b,c] [--out previews.html]
badge-md pdf      <badges.html> [--out badges.pdf]    # only when Playwright is installed
badge-md themes
```

The input format is in [skills/badge-md/references/schema.md](skills/badge-md/references/schema.md) and [schema/badge-md.schema.json](schema/badge-md.schema.json). The six events in [examples/](examples/) and every person in them are fictional.

## Develop

```bash
npm ci               # one dev dependency: jsqr, the decoder for the QR test
npm test             # engine, QR, XSS, CLI and repo tests (node --test)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x sheet, and long names at every size (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

The QR encoder and its decode test come from [menu-md](https://github.com/isatimur/menu-md). The CSV parser comes from [certificate-md](https://github.com/isatimur/certificate-md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
