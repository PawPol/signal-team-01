// The "How much people search for it" card. Coming soon! The hype teammate builds it here.
// `hype` is the answer of src/squishy-hype.mjs ({ days, sample }), or null until the first check finds one.
// The server adds two things for the person who is signed in (see src/alert-style.mjs):
//   hype.jumps → [{ at, up }] the big jumps to mark, found with this person's alert style
//   hype.style → the style's name, e.g. "Only big changes", for the line "Your alert style: …"
// The card's HTML is in public/index.html (#hype-card, #hype-body). Its styles go in public/hype-card.css.
export function renderHype(hype) {}
