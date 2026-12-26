# Flashcards Study App

## [Live Demo](https://dmitryulasau.github.io/LAB-8.1-flashcards-app/)

## About the project

A single-page flashcards app in plain HTML, CSS and JavaScript.

**Run:** open `index.html` in a modern browser.

**Features:** deck and card create/edit/delete, flip, shuffle, search,
keyboard shortcuts, LocalStorage persistence, light and dark themes.

## Reflection

- **Where AI saved time:** scaffolding the layout, dialogs, flip animation
  and storage helpers.
- **AI bug and fix:** removing `.is-flipped` on navigation could briefly show
  the next card's answer. `resetFlip()` turns the transition off while resetting.
- **Refactor:** repeated index-limiting logic became one function:

  ```js
  function clampIndex() {
    const last = getViewCards().length - 1;
    state.activeCardIndex = Math.max(0, Math.min(state.activeCardIndex, last));
  }
  ```

- **Accessibility improvement:** raised border contrast and marked invalid
  fields with `aria-invalid`.
- **Prompt change that helped:** asking for complete files instead of partial
  edits.

### Questions?

[Dmitry Ulasau](https://github.com/dmitryulasau)
