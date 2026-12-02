// Academic symposium: a fine inset frame, the event in spaced capitals, a
// centred display serif name, the institution in italic, a quiet role band.

const INK = '#14213d';

export default {
  id: 'symposium',
  label: 'Academic symposium',
  mood: 'Fine inset frame, centred display serif, institution in italic. Formal and quiet.',
  fonts: ['Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..700', 'IBM+Plex+Sans+Condensed:wght@500;600'],
  nameScale: 0.94,
  ink: INK,
  paper: '#ffffff',
  bandInk: '#0f172a',
  roles: { attendee: '#14213d', speaker: '#8a1c1c', staff: '#1f5a4a', sponsor: '#b8892a', press: '#4b4f6b' },
  css: `
.theme-symposium{background:#fff;color:${INK};font-family:"Newsreader",var(--fallback),Georgia,serif;box-shadow:inset 0 0 0 .7em #fff,inset 0 0 0 .78em ${INK}}
.theme-symposium .b-event{display:flex;flex-direction:column;align-items:center;text-align:center;padding:1.45em 1.8em 0;line-height:1.2}
.theme-symposium .b-event-name{font-size:.8em;font-weight:600;letter-spacing:.16em;text-transform:uppercase}
.theme-symposium .b-sub{font-style:italic;font-size:.9em;margin-top:.15em}
.theme-symposium .b-event::after{content:"";display:block;width:2.6em;height:.07em;background:${INK};margin-top:.55em}
.theme-symposium .b-main{padding:.3em 1.8em .7em;text-align:center}
.theme-symposium .b-greet{font-style:italic;font-size:1.05em}
.theme-symposium .b-name{font-weight:600;letter-spacing:-.012em;line-height:.98;font-variation-settings:"opsz" 72}
.theme-symposium .b-pron{margin-top:.3em;font-style:italic;font-size:1.15em;line-height:1.15}
.theme-symposium .b-foot{margin-top:.55em;text-align:center;justify-content:center}
.theme-symposium .b-org{font-size:1.18em;line-height:1.22}
.theme-symposium .b-org .b-company{font-style:italic}
.theme-symposium .b-fields{justify-content:center;margin-top:.3em;font-size:.92em}
.theme-symposium .b-fields dt{font-family:"IBM Plex Sans Condensed",var(--fallback),sans-serif;font-weight:600;font-size:.78em;letter-spacing:.1em;text-transform:uppercase}
.theme-symposium .b-owner{font-size:1.55em;font-weight:600;line-height:1.05;margin-bottom:.45em}
.theme-symposium .b-info{flex:1 1 auto;min-height:0;font-size:1.05em;line-height:1.38;text-align:start}
.theme-symposium .b-role{margin:0 .78em .78em;background:var(--role);color:var(--role-ink);text-align:center;padding:.5em 1em .5em;font-family:"IBM Plex Sans Condensed",var(--fallback),sans-serif;font-size:1em;font-weight:600;letter-spacing:.22em;text-transform:uppercase;line-height:1.1}
`,
};
