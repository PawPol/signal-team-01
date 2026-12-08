// The "Price of one ball" card. Coming soon! The price teammate builds it here.
// `price` is the answer of src/squishy-price.mjs ({ price, inStock, seller, sample }), or null until
// the first check finds one. The server adds two things for the person who is signed in
// (see src/alert-style.mjs):
//   price.change → one line like "No change since your first check." (it follows the alert style)
//   price.style  → the style's name, e.g. "Only big changes", for the line "Your alert style: …"
// The card's HTML is in public/index.html (#price-card, #price-body). Its styles go in public/price-card.css.
export function renderPrice(price) {}
