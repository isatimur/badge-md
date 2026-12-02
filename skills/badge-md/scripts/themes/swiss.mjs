// Swiss minimal: the role colour as a flat strip on top, one hairline rule,
// a tight grotesk name set low and flush left, and nothing else.

const INK = '#111111';

export default {
  id: 'swiss',
  label: 'Swiss minimal',
  mood: 'Flat colour strip, hairline rules, a tight grotesk name set low and flush left. Calm and exact.',
  fonts: ['Instrument+Sans:wdth,wght@75..100,400..700'],
  nameScale: 0.96,
  ink: INK,
  paper: '#ffffff',
  bandInk: '#111111',
  roles: { attendee: '#111111', speaker: '#e30613', staff: '#0050b4', sponsor: '#ffd200', press: '#8a8a8a' },
  css: `
.theme-swiss{background:#fff;color:${INK};font-family:"Instrument Sans",var(--fallback),"Helvetica Neue",Arial,sans-serif;font-feature-settings:"tnum"}
.theme-swiss .b-role{order:-1;background:var(--role);color:var(--role-ink);padding:.62em 1.4em .56em;font-size:.95em;font-weight:600;letter-spacing:.01em;line-height:1.1}
.theme-swiss .b-event{display:flex;justify-content:space-between;align-items:baseline;gap:1em;margin:.85em 1.4em 0;padding-bottom:.55em;border-bottom:.08em solid ${INK};font-size:.86em;font-weight:600;line-height:1.15}
.theme-swiss .b-sub{font-weight:400;text-align:end}
.theme-swiss .b-main{padding:.6em 1.4em 1em}
.theme-swiss .b-greet{font-size:1em;margin-bottom:.2em}
.theme-swiss .b-namebox{justify-content:flex-end}
.theme-swiss .b-name{font-weight:600;letter-spacing:-.04em;line-height:.93}
.theme-swiss .b-pron{margin-top:.45em;font-size:1.12em;font-weight:500;line-height:1.15}
.theme-swiss .b-foot{margin-top:.75em;padding-top:.55em;border-top:.05em solid ${INK}}
.theme-swiss .b-org{font-size:1.04em;font-weight:500;line-height:1.25}
.theme-swiss .b-org .b-title{font-weight:400}
.theme-swiss .b-fields{margin-top:.25em;font-size:.92em}
.theme-swiss .b-fields dt{color:#5a5a5a}
.theme-swiss .b-owner{font-size:1.5em;font-weight:600;letter-spacing:-.03em;line-height:1;margin-bottom:.5em}
.theme-swiss .b-info{flex:1 1 auto;min-height:0;font-size:1em;line-height:1.38}
`,
};
