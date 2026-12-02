# Event JSON and the CSV

One event is one JSON object. The people come from a CSV. The JSON Schema is in [../schema.json](../schema.json).

## Where the people come from

1. `--csv people.csv` on the command line.
2. Else a `people` list in the JSON.
3. Else the CSV next to the JSON with the same base name: `event.json` → `event.csv`.

## Event fields

| Field | Required | Type | Limit | What it holds |
| --- | --- | --- | --- | --- |
| `event` | yes | text | 60 characters | The event name, at the top of every badge. |
| `subtitle` | no | text | 80 characters | A short line next to the event name, such as the city and dates. |
| `theme` | no | `bold`, `swiss`, `neon`, `symposium`, `meetup` | | Default `bold`. See [themes.md](themes.md). |
| `size` | no | `4x3`, `a6`, `3x4`, `cr80` | | Default `4x3`: 4 × 3 in landscape. `a6` is 105 × 148 mm, `3x4` is 3 × 4 in portrait, `cr80` is an ID card. |
| `sheet` | no | `a4`, `letter`, `none` | | Default `a4`. Badges sit edge to edge with crop marks. The sheet turns to landscape when that fits more. `none` prints one badge per page. |
| `sides` | no | `single`, `duplex`, `fold` | | Default `single`. `duplex` prints each sheet's back after its front, for **flip on long edge**. `fold` prints front and back on one piece to fold in half. |
| `back` | no | `same`, `info` | | For `duplex` and `fold`. `same` repeats the front. `info` prints the owner's name, the `info` text and the QR. |
| `info` | no | text | 500 characters | Text for the info back. A blank line starts a paragraph; lines that start with `- ` make a list. |
| `greeting` | no | text | 40 characters | A line above the name, such as "Hi, I'm". The `meetup` theme adds "Hello, my name is" in English when this is not set; `""` turns it off. |
| `qr` | no | true or false | | A QR code with the person's contact card (vCard): name, company, title, email, phone, url. |
| `fields` | no | list | 3 items | Extra CSV columns to print, such as `["track", "table"]` or `[{ "key": "table", "label": "Table no." }]`. |
| `roles` | no | object | | Role labels and colours. See below. |
| `default_role` | no | text | | The role for rows with an empty `role`. Default `attendee`. |
| `lang` | no | language tag | | Default `en`. `ar`, `he`, `fa` and `ur` set the page right to left. |
| `people` | no | list | 2000 | The people, when there is no CSV. Each is an object with the CSV columns. |
| `$schema` | no | URL | | Lets editors check the file. |

## CSV columns

| Column | Limit | What it does |
| --- | --- | --- |
| `name` | 80 | Required. The full name. Goes into the QR. |
| `badge_name` | 40 | Printed instead of `name` when the full name is long. |
| `pronouns` | 24 | Printed only when the cell is not empty. |
| `role` | 30 | Picks the colour band. Empty means `default_role`. |
| `company`, `title` | 60 | Printed under the name. |
| `email`, `phone`, `url` | 100, 40, 100 | Only in the QR. |
| any other | 40 | Printed when listed in `fields`. |

## Name sizes

A name takes the largest size that fits on one line, or on two lines when that is clearly larger. It never goes under 24 pt: capitals about 6 mm tall, readable at two metres. A name that does not fit at 24 pt on two lines takes more lines, with open spacing. A name that cannot fit at all is an error:

| Size | Warning over | Error over |
| --- | --- | --- |
| `4x3` | 36 characters | 52 characters |
| `a6` | 36 | 70 |
| `3x4` | 26 | 70 |
| `cr80` | 18 | 52 |

When space is short, the badge first shrinks the small text, then drops the extra fields, then the company line. The name always wins.

## Roles

Built in: `attendee`, `speaker`, `staff`, `sponsor`, `press`. Each theme has a colour for each. Change the label or colour, or add a role:

```json
"roles": {
  "attendee": { "label": "Neighbour" },
  "fixer": { "label": "Fixer", "color": "#127a5a" },
  "crew": { "label": "Crew", "color": "#ffb800", "text": "#111111" }
}
```

- A new role needs a `color`.
- The band label colour is picked for contrast. If you set `text`, it must reach 4.5:1 (WCAG AA) on the band, or validation fails and names a colour that works.
