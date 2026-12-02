// Bold conference: a black masthead in wide capitals, a heavy grotesk name,
// and a deep role band across the foot that reads from across the hall.
// Sizes are in em of the badge base size, so one theme fits every badge size.

const INK = '#0c0c0c';

export default {
  id: 'bold',
  label: 'Bold conference',
  mood: 'Black masthead, heavy grotesk name, a deep colour band for the role. Loud and clear.',
  fonts: ['Archivo:wdth,wght@62..125,400..900'],
  nameScale: 1,
  ink: INK,
  paper: '#ffffff',
  bandInk: '#111111',
  roles: { attendee: '#1b3bff', speaker: '#e4002b', staff: '#0c0c0c', sponsor: '#ffb800', press: '#00805a' },
  css: `
.theme-bold{background:#fff;color:${INK};font-family:"Archivo",var(--fallback),"Helvetica Neue",Arial,sans-serif}
.theme-bold .b-event{display:flex;justify-content:space-between;align-items:baseline;gap:1em;background:${INK};color:#fff;padding:.8em 1.45em .72em;font-size:.8em;font-stretch:125%;font-weight:800;letter-spacing:.07em;text-transform:uppercase;line-height:1.1}
.theme-bold .b-sub{font-weight:500;letter-spacing:.05em;text-align:end;font-stretch:100%}
.theme-bold .b-main{padding:.85em 1.3em .85em}
.theme-bold .b-greet{font-weight:700;font-size:1em;margin-bottom:.2em}
.theme-bold .b-name{font-weight:850;letter-spacing:-.03em;line-height:.9}
.theme-bold .b-pron{align-self:flex-start;margin-top:.55em;border:.15em solid ${INK};border-radius:99em;padding:.1em .7em .14em;font-weight:700;font-size:1.05em;line-height:1.15}
.theme-bold .b-foot{margin-top:.65em}
.theme-bold .b-org{font-weight:700;font-size:1.15em;line-height:1.2}
.theme-bold .b-title{font-weight:500}
.theme-bold .b-fields{margin-top:.3em;font-size:.95em}
.theme-bold .b-fields dt{font-weight:800;font-size:.78em;letter-spacing:.08em;text-transform:uppercase}
.theme-bold .b-fields dd{font-weight:500}
.theme-bold .b-owner{font-weight:850;font-size:1.7em;letter-spacing:-.02em;line-height:1;margin-bottom:.45em}
.theme-bold .b-info{flex:1 1 auto;min-height:0;font-size:1.05em;line-height:1.35;font-weight:500}
.theme-bold .b-role{background:var(--role);color:var(--role-ink);padding:.52em .75em .48em;font-size:1.85em;font-stretch:125%;font-weight:900;letter-spacing:.09em;text-transform:uppercase;line-height:1}
`,
};
