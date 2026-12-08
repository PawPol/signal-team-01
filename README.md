# Spider-Man squishy tracker

Is the Mojis Spider-Man mystery squishy getting hotter? This app follows one sealed ball with one button, **Check the squishy**. Two cards fill up as the team builds them:

- **Price of one ball**: today's price on Amazon and whether it's in stock.
- **How much people search for it**: a chart of daily Google searches for "spiderman squishy" in the US, with big jumps marked.

Both cards say **Coming soon** until their teammate builds them. Below the tracker is the **Student workshop**, where each teammate builds a small alert card across the week.

## Your alert style changes your tracker

The alert style you save last on your workshop card (**Tell me fast**, **Balanced** or **Only big changes**) changes what *your* tracker points out. Until you save one, it's Balanced.

| Style | Jumps marked on the search chart | Price line |
| --- | --- | --- |
| Tell me fast | small moves too (practice numbers: 7) | any change of a cent or more |
| Balanced | the usual big jumps (practice numbers: 2) | 50 cents or more |
| Only big changes | only the biggest jump (practice numbers: 1) | $1 or more |

Two accounts looking at the same numbers can see different marks. On Wednesday, **Suggest for me** proposes a style and your **Useful / Not useful** ratings change the next suggestion. This lives in `src/alert-style.mjs`; the cards read it, you don't need to change it.

## Run on your own laptop

Install Node.js 24 LTS, open this folder in Terminal, then run:

```sh
npm ci
npm test
npm start
```

`npm test` reports **31 passing tests and 0 failures**. Open the address printed by `npm start`, normally `http://127.0.0.1:3000`. `npm start` restarts the server by itself when a file changes, so you don't need to stop it after Claude edits your code (just reload the page). If port 3000 is busy, stop the earlier server with **Ctrl+C** or run `PORT=3001 npm start`. The local server keeps accounts in `.classroom/data.sqlite`, which it creates by itself.

## Live numbers and practice numbers

The live numbers come from Firecrawl's Alexandria data library. Only the **server** talks to Firecrawl, using the `FIRECRAWL_API_KEY` that your instructor sets on Vercel. The key never goes into the browser, this repo, screenshots or your Build Log.

On your laptop there is no key, so the app uses made-up **practice numbers** with a small "sample data" tag. That is normal.

To save paid credits, the server remembers each answer for 15 minutes and makes at most 20 paid lookups per hour for the whole app. All of this lives in `src/firecrawl.mjs`; you don't need to change it.

## Tuesday: test a shared room

Your instructor hosts the team's live link (Vercel with a Neon database). Open it twice: on two laptops, or in a normal window and a private (incognito) window.

1. In the first window, select **Create account**, use a made-up alias and a classroom-only password, and leave the room code empty to create a room. Copy the room code and share it only with your partner.
2. In the second window, create **a separate** account with the same room code.
3. In the first window, under **Room options**, pick the team's alert style (Tell me fast, Balanced or Only big changes) and click **Save room choice**. The second window shows the new value without refreshing. **Room activity** right under it lists who did what and when.
4. Each person's own tracker and workshop card stay private. Room members see only the shared choice and the activity list.

**Try private demo** keeps everything in this browser tab and is fine for a quick look.

## Build your feature across the week

Each teammate owns one workshop card: `first-choice`, `early-alert` or `quiet-shift`, in `src/features/`. Follow the [workshop instructions](exercises/README.md) and check your work with `node exercises/check.mjs <day> <feature>`, for example `node exercises/check.mjs 2 early-alert`. Run `npm test` before you ask a teammate to review.

## Where the pieces live

| File | What it does |
| --- | --- |
| `public/index.html`, `public/track.mjs`, `public/track.css` | The page, the tracker box and its look. |
| `public/price-card.mjs`, `public/price-card.css` | How the "Price of one ball" card looks (the price teammate builds it). |
| `public/hype-card.mjs`, `public/hype-card.css` | How the "How much people search for it" card looks (the hype teammate builds it). |
| `src/squishy.mjs` | What "Check the squishy" does on the server: it runs every card's lookup. |
| `src/squishy-price.mjs`, `src/squishy-hype.mjs` | Each card's own lookup (coming soon: each teammate builds one). |
| `src/firecrawl.mjs` | The shared Firecrawl helper: key, practice numbers, 15-minute memory, hourly limit. |
| `src/change-detector.mjs` | Finds big jumps in a list of numbers. |
| `src/alert-style.mjs` | Your alert style: which jumps get marked on the search chart, what counts as a price change, and the practice search numbers. |
| `src/features/`, `public/student-feature.mjs`, `src/bandit.mjs` | The Student workshop cards and their learning. |
| `src/service.mjs`, `src/storage.mjs`, `src/room.mjs` | Accounts, rooms, saved data and room activity. |
| `server.mjs`, `api/classroom.mjs`, `vercel.json` | The local web server and the deployed API. |

More on how a save travels from one window to another: [database walkthrough](docs/storage.md).
