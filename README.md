# Portfolio
Personal portfolio site I made in a weekend for myself. Uses Three.js for 3D graphics cuz thats the meta
![Preview](images/preview.png)

## How?
I used Vite.Js and the React.JS framework with JavaScript, along with Three.js and no CSS library.

## Why?
I needed a portfolio site. I have many projects, and yet I never had a clean way to showcase them other than my messy GitHub and LinkedIn.

## Run It
Run these commands.
`npm install`
`npm run dev -- --port 5000` (or plain `npm run dev`)

The dev server serves the site at `http://localhost:5000/portfolio/`.

## Blog (works on GitHub Pages)
Posts are plain Markdown files in `src/content/posts/`. No CMS, no server —
they're bundled at build time, so they work on static hosting.

To add a post, create `src/content/posts/my-post.md`:

```md
---
title: My post
date: 2026-11-17
summary: One-line summary shown in the index.
tags: [embedded, stm32]
---

...markdown body...
```

Supported Markdown: headings, bold/italic, inline code, links, images,
fenced code blocks (with language label), lists, blockquotes, tables, `---` rules.
Put images in `public/` and reference them as `./image.png` from the post.

Two things that keep the blog working on Pages — don't change these without a plan:
1. `src/main.jsx` uses `HashRouter`. GitHub Pages has no SPA fallback, so
   hash routes (`#/blog/slug`) are what make deep links and refreshes work.
2. `src/blog/posts.js` loads posts with `import.meta.glob(..., { query: '?raw', eager: true })`.
   That inlines every post into the bundle at build time — no runtime fetching.

## Deploy
`npm run build` then `npm run deploy` (pushes `dist/` to the `gh-pages` branch).

## AI Usage
I did not use AI to write this code; however, I did use AI tools for research and debugging purposes only. Unless otherwise stated, all code is written explicitly by me, and in cases where code was taken from other online sources such as Wikipedia, see code comments.
