---
name: Curt
description: A short link, flown as ship signal flags.
colors:
  signal-blue: "#0a3f8f"
  hull-white: "#ffffff"
  deck-navy: "#0a2450"
  signal-yellow: "#ffd21f"
  haze: "#cfdff7"
  warning-pink: "#ffcdc7"
  flag-blue: "#1557b8"
  flag-red: "#d8232a"
  flag-black: "#111111"
typography:
  display:
    fontFamily: "Overpass, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 800
  headline:
    fontFamily: "Overpass, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 800
  body:
    fontFamily: "Overpass, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
  label:
    fontFamily: "Overpass, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: "1.5rem"
rounded:
  base: "0.25rem"
components:
  button-primary:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.deck-navy}"
    rounded: "{rounded.base}"
    padding: "0 2rem"
    height: "3.5rem"
  button-outline:
    backgroundColor: "{colors.signal-blue}"
    textColor: "{colors.hull-white}"
    rounded: "{rounded.base}"
    padding: "0 2rem"
    height: "3.5rem"
  input:
    backgroundColor: "{colors.hull-white}"
    textColor: "{colors.deck-navy}"
    rounded: "{rounded.base}"
    padding: "0.25rem 1rem"
    height: "3.5rem"
---

# Design System: Curt

## Overview

**Creative North Star: "The Signal Hoist"**

A short code is a signal: a few marks that stand for a long message. The page is one field of signal blue with white fields to fill in, one yellow action, and the code flown as International Code of Signals flags. Everything except the flags is plain and familiar.

**Key Characteristics:**

- One full-strength blue ground, no cards or panels
- One yellow action per view
- Flags are the only ornament, and they always spell something

## Colors

Flat bunting colors on a deep blue ground.

### Primary

- **Signal Yellow** (#ffd21f): the main action, focus on inputs, text selection.

### Neutral

- **Signal Blue** (#0a3f8f): the page.
- **Hull White** (#ffffff): text on blue, input fields, outlines, focus on buttons.
- **Deck Navy** (#0a2450): text on white and on yellow.
- **Haze** (#cfdff7): secondary text on blue.
- **Warning Pink** (#ffcdc7): error text and rings on blue.

### Named Rules

**The Red Stays on the Flags Rule.** Flag Red (#d8232a) is unreadable on the blue ground. Errors use Warning Pink.

## Typography

**Font:** Overpass, a face drawn from road signs, self-hosted as a variable font. One family for everything.

### Hierarchy

- **Display** (800, 3.75rem; 1.875rem on phones): the finished short link.
- **Headline** (800, 3rem; 2.25rem on phones): the page heading.
- **Body** (400, 1.125rem): text and inputs. The long link field is 1.25rem.
- **Label** (600, 1.125rem): field labels, sentence case.

## Layout

One left-aligned column, at most 80rem wide, with 1.25rem side padding on phones and 2.5rem from 640px. The two optional fields and the button share a row from 768px and stack below it. Gaps are 1.75rem inside the form and 3rem before the flags.

## Elevation & Depth

None. No shadows, no layers.

## Shapes

Corners are 0.25rem everywhere. Flags have square corners and a thin white outline, so blue flags stay visible on blue.

## Components

### Buttons

Solid and plain, 3.5rem high. The primary button is yellow and gets lighter on hover. The secondary one is a white outline on blue. Focus is a 3px white ring. Disabled buttons are 70% opaque.

### Inputs

White, 3.5rem high; the long link field is 4.5rem. Focus is a 3px yellow ring. An invalid field has a pink ring and label, with the message right under it.

### Flag hoist

One flag per character: letters are square, digits are pennants, `-` and `_` are a bare line. Flags are between 2.5rem and 7rem high, sized to fit the code on one line, then they wrap. They rise in 400ms when a character is typed, and one by one (60ms apart) on the result. Without motion if the user prefers less.

## Do's and Don'ts

### Do:

- **Do** show the plain text next to the flags. Flags do not show letter case, and codes are case-sensitive.
- **Do** keep flags hidden from screen readers.
- **Do** follow the International Code of Signals exactly in `src/lib/signal-flags.ts`.

### Don't:

- **Don't** use flags as random decoration.
- **Don't** add a second yellow button to a view.
