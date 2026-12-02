// Hackathon neon: a near-black card with a dot grid, a neon stripe down the
// side in the role colour, a white grotesk name and terminal-style details.

const BG = '#0b0d12';
const INK = '#f1f4f8';

export default {
  id: 'neon',
  label: 'Hackathon neon',
  mood: 'Near-black card, dot grid, a neon role stripe and terminal details. Made for builders.',
  fonts: ['Space+Grotesk:wght@500;700', 'JetBrains+Mono:wght@500;700;800'],
  nameScale: 1,
  ink: INK,
  paper: BG,
  bandInk: BG,
  roles: { attendee: '#16e0ff', speaker: '#ff2bd6', staff: '#a3ff12', sponsor: '#ffe014', press: '#b38cff' },
  css: `
.theme-neon{background-color:${BG};background-image:radial-gradient(circle,#252b37 .09em,transparent .1em);background-size:1.1em 1.1em;background-position:.55em .55em;color:${INK};font-family:"Space Grotesk",var(--fallback),"Helvetica Neue",Arial,sans-serif;border-inline-start:.7em solid var(--role)}
.theme-neon .b-event{display:flex;justify-content:space-between;align-items:baseline;gap:1em;padding:1em 1.25em .3em;font-family:"JetBrains Mono",var(--fallback),ui-monospace,monospace;font-size:.76em;font-weight:500;color:#a7b0bd;line-height:1.2}
.theme-neon .b-event-name{font-weight:800;color:${INK}}
.theme-neon .b-event-name::before{content:"> ";color:var(--role)}
.theme-neon .b-sub{text-align:end}
.theme-neon .b-main{padding:.35em 1.25em .9em}
.theme-neon .b-greet{font-family:"JetBrains Mono",var(--fallback),monospace;font-size:.9em;color:#a7b0bd;margin-bottom:.2em}
.theme-neon .b-name{font-weight:700;letter-spacing:-.035em;line-height:.92;color:#fff}
.theme-neon .b-pron{align-self:flex-start;margin-top:.55em;background:${INK};color:${BG};padding:.12em .5em .1em;font-family:"JetBrains Mono",var(--fallback),monospace;font-weight:800;font-size:.98em;line-height:1.2}
.theme-neon .b-foot{margin-top:.7em}
.theme-neon .b-org{font-family:"JetBrains Mono",var(--fallback),monospace;font-size:.92em;font-weight:500;color:#d4dae3;line-height:1.3}
.theme-neon .b-org .b-company{color:${INK};font-weight:700}
.theme-neon .b-fields{margin-top:.3em;font-family:"JetBrains Mono",var(--fallback),monospace;font-size:.86em}
.theme-neon .b-fields dt{color:#8b96a5}
.theme-neon .b-fields dt::after{content:":"}
.theme-neon .b-owner{font-size:1.6em;font-weight:700;letter-spacing:-.03em;line-height:1;color:#fff;margin-bottom:.5em}
.theme-neon .b-info{flex:1 1 auto;min-height:0;font-family:"JetBrains Mono",var(--fallback),monospace;font-size:.9em;line-height:1.45;color:#d4dae3}
.theme-neon .b-info li::before{content:"$";color:var(--role)}
.theme-neon .b-qr{outline:.12em solid var(--role);outline-offset:.12em}
.theme-neon .b-role{background:var(--role);color:var(--role-ink);padding:.55em 1em .5em;font-family:"JetBrains Mono",var(--fallback),monospace;font-size:1.3em;font-weight:800;letter-spacing:.16em;text-transform:uppercase;line-height:1}
.theme-neon .b-role-label::before{content:"[ "}
.theme-neon .b-role-label::after{content:" ]"}
`,
};
