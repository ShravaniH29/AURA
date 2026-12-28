# Aura

**A private space for putting things down, keeping what matters, and noticing yourself over time.**

[Open the live prototype](https://aura-private-space.netlify.app) · [Read the case study on Behance](https://www.behance.net/gallery/255614905/Aura-UXUI-Case-Study)

![Aura's home page. Six places are listed on the left. A thin blue line leaves the rule under Over time and draws four widening circles through one shared point.](aura-home.jpg)

Aura is a personal reflection product built on a simple idea: some things don't need to be fixed, explained or turned into advice. It gives people somewhere private to say what is on their mind, keep what matters, and see which thoughts change and which ones stay.

## The idea

**Express → Record → Reflect**

- **Express:** put a thought down in whatever form it comes.
- **Record:** keep what matters without overwriting the original.
- **Reflect:** notice what changes and what stays with you.

## The six places

| Place | What it is for |
| --- | --- |
| **Today** | A gentle way in. A held pause, then one question. |
| **Express** | Write freely, skip the prompt if you like, and keep the entry when you're ready. |
| **This week** | Seven days on a quiet thread, with one thing you might notice. |
| **Record** | Everything you chose to keep, in your own words. You can add how you see it now beneath the original. |
| **Over time** | One thought you keep returning to, opened one layer at a time. |
| **What I remember** | Things you've shared with Aura. You decide what it remembers and, separately, what it can use for suggestions. |

## One thread

On the home page, a single line runs from the place you are looking at and takes the shape of what happens to a thought there. The dot is the thought.

| Place | What the line does |
| --- | --- |
| **Today** | Circles the dot and slowly breathes |
| **Express** | Becomes handwriting, with the part still to be written left faint |
| **This week** | Marks seven days, filled for the days you came and hollow for the days you missed |
| **Record** | Folds itself away |
| **Over time** | Returns to the same point in wider circles |
| **What I remember** | Ties a knot around the dot |

The same line appears twice inside the prototype: on the way into writing, and after an entry is kept. The writing screen itself stays still. For anyone who has reduced motion turned on, the line is drawn without moving.

## Design principles

- Your words remain the source of truth.
- Reflection is optional, and prompts can always be skipped.
- Your original entry is never overwritten.
- Aura notices. It never scores or diagnoses.
- Colour shows what something does in the interface. It never rates a feeling.
- Depth comes through space, lightness and layering.
- The interface should never compete with what someone came to say.

## What works in the prototype

- Entries you keep, thoughts you add later, and changes to what Aura remembers are all saved in your browser. They are still there when you come back.
- There is no account and no server. Your entries stay in the browser you wrote them in, and clearing its data removes them.
- The entries and memories already inside, the weekly reflection and the internship thread are sample content. They show how Aura feels after a few months of use.
- Saved entries can't be deleted yet. That is the next thing I would add.

## Built with

HTML, CSS and JavaScript. The screens render with React, and the thread is drawn on canvas. Type is set in Newsreader and Figtree.

| File | What it does |
| --- | --- |
| `index.html` | The home page, and moving between the six places |
| `Aura - 01` to `Aura - 06` | One file for each place |
| `aura-store.js` | Shared state, and saving to the browser |
| `aura-thread.js` | The moving line |
| `aura-theme.css` | Colour, type, spacing and motion values |
| `ios-frame.jsx` | The phone frame |
| `support.js` | The runtime that renders the screens |

To run it on your own computer, open the folder in VS Code and start `index.html` with the Live Server extension. Opening the file by double-clicking leaves the inner screens blank, because the browser blocks them from loading.

## Project

**Designed by:** Shravani Hattargi  
**Role:** Product Designer  
**Focus:** Product thinking, UX, UI, interaction design  
**Year:** 2026
