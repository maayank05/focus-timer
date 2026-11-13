# Focus timer

Pomodoro, 25 and 5. Rings and notifies when a block ends, and keeps a log of the day.

**Live:** https://maayank05.github.io/focus-timer/

![Focus timer preview](preview.png)

## What it does

- 25/5, 50/10 or 15/3 pomodoro blocks with a progress ring
- Chime through the Web Audio API, desktop alerts through the Notifications API
- Pick what you are working on; finished blocks are logged for the day
- Space starts and pauses; the tab title counts down

## How it's built

- Timestamps, not counters.The end time is stored and the clock is redrawn from it, so a sleeping tab never drifts.
- Notifications API.Permission is asked only when you press the button, and the tab title counts down too.
- No backend.Today's blocks live in localStorage and reset at midnight.

No framework, no build step, no backend. Everything you enter stays in your browser's localStorage.

## Run it

Open `index.html` in a browser, or serve the folder:

```
npx serve .
```

Desktop notifications need the page served over https or from localhost; opening the file directly still plays the chime.

| File | What it is |
| --- | --- |
| `index.html` | The page |
| `style.css` | Design tokens and the tool's styles |
| `app.js` | All behaviour |

## Behind it

The task list is a hint. Most of my working day is Anaplan modules, SQL and Power BI, and outside work I play chess.

## About

A small tool, sized to finish in a weekend. Built by **Mayank Pugalia**, data analyst and Anaplan consultant. [Portfolio](https://mayank-pugalia-portfolio.vercel.app) · [LinkedIn](https://linkedin.com/in/mayankpugalia05) · [LeetCode](https://leetcode.com/u/maayank05/)

MIT licensed.
