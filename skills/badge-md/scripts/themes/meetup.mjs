// Friendly community meetup: the whole badge in the role colour, like a
// "Hello, my name is" sticker, with the name on a white rounded panel.

const INK = '#1d1a2b';

export default {
  id: 'meetup',
  label: 'Friendly meetup',
  mood: 'A "Hello, my name is" sticker: the badge in the role colour, the name on a white panel. Warm and easy.',
  fonts: ['Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,400..800', 'Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400'],
  nameScale: 0.94,
  greeting: 'Hello, my name is',
  ink: INK,
  paper: '#ffffff',
  bandInk: INK,
  roles: { attendee: '#d7263d', speaker: '#2546c8', staff: '#127a5a', sponsor: '#ffc233', press: '#6a3fd0' },
  css: `
.theme-meetup{background:var(--role);color:var(--role-ink);font-family:"Atkinson Hyperlegible",var(--fallback),"Helvetica Neue",Arial,sans-serif}
.theme-meetup .b-event{display:flex;justify-content:space-between;align-items:baseline;gap:1em;padding:.95em 1.2em 0;font-size:.82em;font-weight:700;line-height:1.15}
.theme-meetup .b-sub{font-weight:400;text-align:end}
.theme-meetup .b-main{padding:.35em .9em .75em}
.theme-meetup .b-greet{font-family:"Bricolage Grotesque",var(--fallback),sans-serif;font-weight:800;font-size:1.75em;letter-spacing:-.02em;line-height:1;padding:0 .2em .3em}
.theme-meetup .b-namebox{background:#fff;color:${INK};border-radius:.9em;padding:.4em .8em;box-shadow:inset 0 -.25em 0 rgba(0,0,0,.06)}
.theme-meetup .b-name{font-family:"Bricolage Grotesque",var(--fallback),sans-serif;font-weight:800;letter-spacing:-.025em;line-height:.95;font-variation-settings:"opsz" 96}
.theme-meetup .b-pron{align-self:flex-start;margin:.5em .2em 0;border:.14em solid currentColor;border-radius:99em;padding:.08em .65em .12em;font-weight:700;font-size:1.02em;line-height:1.15}
.theme-meetup .b-foot{margin-top:.5em;padding:0 .2em}
.theme-meetup .b-org{font-size:1.08em;font-weight:700;line-height:1.25}
.theme-meetup .b-org .b-title{font-weight:400}
.theme-meetup .b-fields{margin-top:.25em;font-size:.95em}
.theme-meetup .b-fields dt{font-weight:400}
.theme-meetup .b-fields dt::after{content:":"}
.theme-meetup .b-fields dd{font-weight:700}
.theme-meetup .b-qr{border-radius:.3em;overflow:hidden}
.theme-meetup .b-back{gap:0}
.theme-meetup .b-owner{font-family:"Bricolage Grotesque",var(--fallback),sans-serif;font-weight:800;font-size:1.6em;letter-spacing:-.02em;line-height:1;padding:0 .15em .4em}
.theme-meetup .b-info{flex:1 1 auto;min-height:0;background:#fff;color:${INK};border-radius:.9em;padding:.7em .9em;font-size:1em;line-height:1.38}
.theme-meetup .b-role{display:flex;justify-content:center;padding:0 1em .9em;font-family:"Bricolage Grotesque",var(--fallback),sans-serif;font-size:1.05em;font-weight:800;letter-spacing:.1em;text-transform:uppercase;line-height:1}
.theme-meetup .b-role-label{border:.13em solid currentColor;border-radius:99em;padding:.35em 1em .3em}
`,
};
