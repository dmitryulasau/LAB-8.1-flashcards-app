const state = { ...addBuiltInDecks(loadState()), activeCardIndex: 0 };
saveState(state);

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

/*
 * Scheduling: a fixed-interval strategy, counted in calendar days.
 *   again = stays due now     hard = in 1 day
 *   good  = in 3 days         easy = in 7 days
 * A card becomes due at local midnight of its review day. Cards with no
 * dueAt (new cards) are due immediately. The button labels come from this table.
 */
const INTERVAL_DAYS = { again: 0, hard: 1, good: 3, easy: 7 };
const TIPS = [
  "Say the answer out loud before you flip the card.",
  "Rate honestly. “Again” keeps a card due today.",
  "Short, frequent sessions work better than one long one.",
  "Keep each card to a single idea.",
];

const deckList = $("#deck-list");
const deckDialog = $("#deck-dialog");
const cardDialog = $("#card-dialog");
const nameInput = $("#deck-name");
const frontInput = $("#front-input");
const backInput = $("#back-input");
const searchInput = $("#search-input");
const cardEl = $("#card");

const MORE_ICON =
  '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>';
const deckMenu = $("#deck-menu");

let menuDeckId = null;
let editingDeckId = null; // null means creating
let editingCardId = null;
let shuffledIds = null; // null means original order
let shownCardId = null;
let query = "";
let filter = "all"; // all | due | saved
let tipIndex = 0;
let toastTimer;
const reviewedIds = new Set(); // cards rated during this session (since page load)

const getActiveDeck = () => state.decks.find((d) => d.id === state.activeDeckId);
const getCards = () => state.cardsByDeckId[state.activeDeckId] ?? [];
const getCurrentCard = () => getViewCards()[state.activeCardIndex];
const isDue = (card) => !card.dueAt || card.dueAt <= Date.now();
const intervalLabel = (days) => (days === 0 ? "today" : `${days} ${days === 1 ? "day" : "days"}`);

function getDueAt(rating) {
  const days = INTERVAL_DAYS[rating];
  if (days === 0) return Date.now();
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

// "Reviewed" = rated this session and no longer due; "remaining" = still due
function getSession(cards = getCards()) {
  const remaining = cards.filter(isDue).length;
  const reviewed = cards.filter((c) => reviewedIds.has(c.id) && !isDue(c)).length;
  const total = reviewed + remaining;
  return { reviewed, remaining, percent: total ? Math.round((reviewed / total) * 100) : 0 };
}
const plural = (n) => `${n} ${n === 1 ? "card" : "cards"}`;
const setInvalid = (input, invalid) => input.setAttribute("aria-invalid", String(invalid));

// Shuffled and filtered view; never mutates the saved array
function getViewCards() {
  let cards = getCards();
  if (shuffledIds) {
    cards = shuffledIds.map((id) => cards.find((c) => c.id === id)).filter(Boolean);
  }
  if (filter === "due") cards = cards.filter(isDue);
  if (filter === "saved") cards = cards.filter((c) => c.starred);
  if (query) {
    cards = cards.filter((c) => `${c.front}\n${c.back}`.toLowerCase().includes(query));
  }
  return cards;
}

function toast(message) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 2500);
}

function persist(message) {
  if (!saveState(state)) toast("Could not save. Browser storage may be full or blocked.");
  else if (message) toast(message);
}

function clampIndex() {
  const last = getViewCards().length - 1;
  state.activeCardIndex = Math.max(0, Math.min(state.activeCardIndex, last));
}

function clearView() {
  searchInput.value = "";
  query = "";
  filter = "all";
}

// ---------- Rendering ----------
function renderDeckList() {
  const items = state.decks.map((deck, i) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    const icon = document.createElement("span");
    const text = document.createElement("span");
    const count = document.createElement("small");

    button.type = "button";
    button.className = "deck-btn";
    button.dataset.id = deck.id;
    button.title = deck.name;
    if (deck.id === state.activeDeckId) button.setAttribute("aria-current", "true");

    icon.className = "deck-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.style.setProperty("--hue", (245 + i * 67) % 360);
    icon.textContent = [...deck.name][0].toUpperCase();

    text.className = "deck-text";
    const cards = state.cardsByDeckId[deck.id];
    const due = cards.filter(isDue).length;
    count.textContent = due ? `${plural(cards.length)} · ${due} due` : plural(cards.length);
    text.append(deck.name, count);
    button.append(icon, text);
    const more = document.createElement("button");
    more.type = "button";
    more.className = "deck-more";
    more.dataset.menu = deck.id;
    more.setAttribute("aria-label", `Options for ${deck.name}`);
    more.innerHTML = MORE_ICON; // static markup, no user input

    li.append(button, more);
    return li;
  });

  if (items.length === 0) {
    const li = document.createElement("li");
    li.className = "muted label";
    li.textContent = "No decks yet";
    items.push(li);
  }
  deckList.replaceChildren(...items);
}

function setFlipped(flipped) {
  cardEl.classList.toggle("is-flipped", flipped);
  $("#card-front").setAttribute("aria-hidden", String(flipped));
  $("#card-back").setAttribute("aria-hidden", String(!flipped));
  $("#rating").hidden = !flipped;
}

function resetFlip() {
  cardEl.classList.add("no-anim"); // don't reveal the next answer mid-animation
  setFlipped(false);
  void cardEl.offsetWidth; // force a reflow before restoring the transition
  cardEl.classList.remove("no-anim");
}

function fillFace(element, text) {
  element.querySelector(".card-text").textContent = text;
  element.dataset.size = text.length > 120 ? "long" : text.length > 30 ? "medium" : "short";
}

function getEmptyMessage() {
  if (!getActiveDeck()) return "Create a deck to start studying";
  if (!getCards().length) return "No cards yet. Choose “New card” to add one.";
  if (query) return "No cards match your search";
  if (filter === "saved") return "No saved cards yet";
  return getSession().reviewed ? "Session complete. Nothing left to review." : "Nothing due today";
}

function renderDashboard() {
  const cards = getCards();
  const { reviewed, remaining, percent } = getSession(cards);

  $("#ring").style.setProperty("--value", percent);
  $("#ring").setAttribute("aria-valuenow", percent);
  $("#ring-text").textContent = `${percent}%`;
  $("#stat-seen").textContent = reviewed;
  $("#stat-left").textContent = remaining;
  $("#stat-due").textContent = Object.values(state.cardsByDeckId).flat().filter(isDue).length;
  $("#stat-saved").textContent = cards.filter((c) => c.starred).length;
  $("#tip").textContent = TIPS[tipIndex];

  let note = "";
  if (!cards.length) note = getActiveDeck() ? "Add a card to start a session." : "";
  else if (!remaining) note = reviewed ? "Session complete 🎉" : "Nothing due today.";
  if ($("#session-note").textContent !== note) $("#session-note").textContent = note;
}

function renderStudy() {
  const cards = getViewCards();
  const card = getCurrentCard();
  const index = state.activeCardIndex;
  const changed = !card || card.id !== shownCardId;

  if (changed) resetFlip();
  shownCardId = card?.id ?? null;

  fillFace($("#card-front"), card?.front ?? getEmptyMessage());
  fillFace($("#card-back"), card?.back ?? "");
  $("#card-counter").textContent = card ? `Card ${index + 1} of ${cards.length}` : "";
  if (changed) $("#card-status").textContent = card ? `Front: ${card.front}` : getEmptyMessage();

  const narrowed = query || filter !== "all";
  $("#match-count").textContent = narrowed ? `${cards.length} of ${plural(getCards().length)} shown` : "";

  const star = $("#star-btn");
  star.setAttribute("aria-pressed", String(Boolean(card?.starred)));
  star.disabled = !card;

  $("#card-actions").hidden = !card;
  cardEl.disabled = !card;
  $("#flip-btn").disabled = !card;
  $("#prev-btn").disabled = !card || index === 0;
  $("#next-btn").disabled = !card || index === cards.length - 1;
  $("#shuffle-btn").disabled = cards.length < 2;
}

function render() {
  const deck = getActiveDeck();
  const cards = getCards();

  $("#deck-title").textContent = deck ? deck.name : "No deck selected";
  $("#deck-meta").textContent = deck ? `${plural(cards.length)}, ${cards.filter(isDue).length} to review today` : "";
  searchInput.disabled = !deck;
  $("#edit-deck-btn").disabled = !deck;
  $("#delete-deck-btn").disabled = !deck;
  $("#new-card-btn").disabled = !deck;
  $$("[data-filter]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
    button.disabled = !deck;
  });

  renderDeckList();
  renderStudy();
  renderDashboard();
}

function setActiveDeck(id) {
  state.activeDeckId = id;
  state.activeCardIndex = 0;
  shuffledIds = null;
  clearView();
}

// ---------- Deck actions ----------
function openDeckDialog(deck = null) {
  editingDeckId = deck?.id ?? null;
  $("#deck-dialog-title").textContent = deck ? "Edit deck" : "New deck";
  nameInput.value = deck?.name ?? "";
  $("#deck-error").textContent = "";
  setInvalid(nameInput, false);
  deckDialog.showModal();
}

function saveDeck(event) {
  event.preventDefault();
  const name = nameInput.value.trim();
  setInvalid(nameInput, !name);

  if (!name) {
    $("#deck-error").textContent = "Please enter a deck name.";
    nameInput.focus();
    return;
  }

  if (editingDeckId) {
    state.decks.find((d) => d.id === editingDeckId).name = name;
  } else {
    const deck = { id: crypto.randomUUID(), name, createdAt: Date.now() };
    state.decks.push(deck);
    state.cardsByDeckId[deck.id] = [];
    setActiveDeck(deck.id);
  }

  deckDialog.close();
  render();
  persist("Deck saved");
}

function deleteDeck() {
  const deck = getActiveDeck();
  if (!deck) return;
  const note = deck.id.startsWith("builtin-") ? "\nThis built-in deck returns when you reload." : "";
  if (!confirm(`Delete "${deck.name}" and all its cards?${note}`)) return;

  state.decks = state.decks.filter((d) => d.id !== deck.id);
  delete state.cardsByDeckId[deck.id];
  setActiveDeck(state.decks[0]?.id ?? null);
  render();
  persist("Deck deleted");
  $("#new-deck-btn").focus();
}

// ---------- Card actions ----------
function openCardDialog(card = null) {
  editingCardId = card?.id ?? null;
  $("#card-dialog-title").textContent = card ? "Edit card" : "New card";
  frontInput.value = card?.front ?? "";
  backInput.value = card?.back ?? "";
  $("#card-error").textContent = "";
  setInvalid(frontInput, false);
  setInvalid(backInput, false);
  cardDialog.showModal();
}

function saveCard(event) {
  event.preventDefault();
  const front = frontInput.value.trim();
  const back = backInput.value.trim();
  setInvalid(frontInput, !front);
  setInvalid(backInput, !back);

  if (!front || !back) {
    $("#card-error").textContent = "Please fill in both sides.";
    (front ? backInput : frontInput).focus();
    return;
  }

  const cards = getCards();
  if (editingCardId) {
    const card = cards.find((c) => c.id === editingCardId);
    Object.assign(card, { front, back, updatedAt: Date.now() });
    clampIndex(); // the edited card may no longer match the search
    shownCardId = null;
  } else {
    const card = { id: crypto.randomUUID(), front, back, updatedAt: Date.now() };
    cards.push(card);
    shuffledIds?.push(card.id);
    clearView(); // make sure the new card is visible
    state.activeCardIndex = getViewCards().length - 1;
  }

  cardDialog.close();
  render();
  persist("Card saved");
}

function deleteCard() {
  const card = getCurrentCard();
  if (!card) return;
  const note = card.id.startsWith("builtin-") ? "\nThis built-in card returns when you reload." : "";
  if (!confirm(`Delete this card?${note}`)) return;

  // delete by id: the view position may differ from the saved position
  state.cardsByDeckId[state.activeDeckId] = getCards().filter((c) => c.id !== card.id);
  clampIndex();
  render();
  persist("Card deleted");
  (getCurrentCard() ? cardEl : $("#new-card-btn")).focus();
}

function toggleStar() {
  const card = getCurrentCard();
  if (!card) return;
  card.starred = !card.starred;
  const message = card.starred ? "Card saved to favorites" : "Card removed from favorites";
  clampIndex();
  render();
  persist(message);
  if ($("#star-btn").disabled) $('[data-filter="all"]').focus();
}

// ---------- Study ----------
function flipCard() {
  const card = getCurrentCard();
  if (!card) return;
  const flipped = !cardEl.classList.contains("is-flipped");
  setFlipped(flipped);
  $("#card-status").textContent = flipped ? `Back: ${card.back}` : `Front: ${card.front}`;
}

function rateCard(rating) {
  const card = getCurrentCard();
  if (!card || !cardEl.classList.contains("is-flipped")) return;

  // remember the order before rating, starting after the current card
  const ids = getViewCards().map((c) => c.id);
  const at = state.activeCardIndex;
  const queue = [...ids.slice(at + 1), ...ids.slice(0, at + 1)];

  card.rating = rating;
  card.dueAt = getDueAt(rating);
  reviewedIds.add(card.id);
  tipIndex = (tipIndex + 1) % TIPS.length;

  // go to the next card that is still due
  const view = getViewCards();
  const nextId = queue.find((id) => view.some((c) => c.id === id && isDue(c)));
  if (nextId) state.activeCardIndex = view.findIndex((c) => c.id === nextId);
  clampIndex();
  shownCardId = null; // show the question side
  render();

  const days = INTERVAL_DAYS[rating];
  const feedback = days ? `Next review in ${intervalLabel(days)}` : "You will see this card again";
  persist(getSession().remaining ? feedback : `${feedback}. Session complete!`);
  (getCurrentCard() ? cardEl : $('[data-filter="all"]')).focus();
}

function goTo(index) {
  if (index < 0 || index >= getViewCards().length) return;
  const focused = document.activeElement;
  state.activeCardIndex = index;
  renderStudy();
  if (focused?.disabled) cardEl.focus(); // don't lose focus at either end
}

function shuffleCards() {
  const ids = getCards().map((c) => c.id);
  for (let i = ids.length - 1; i > 0; i--) {
    // Fisher-Yates
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  shuffledIds = ids;
  state.activeCardIndex = 0;
  shownCardId = null;
  renderStudy();
  toast("Cards shuffled");
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $("#study").requestFullscreen();
  } catch {
    toast("Fullscreen is not available in this browser");
  }
}

function handleShortcuts(event) {
  if (document.querySelector("dialog[open]")) return;
  const key = event.key.toLowerCase();

  if ((event.ctrlKey || event.metaKey) && key === "k") {
    event.preventDefault();
    searchInput.focus();
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (deckMenu.matches(":popover-open")) return;
  if (event.repeat && !key.startsWith("arrow")) return; // holding a key rates once
  if (event.target.closest("input, textarea")) return;

  if (key === "arrowleft") {
    event.preventDefault();
    goTo(state.activeCardIndex - 1);
  } else if (key === "arrowright") {
    event.preventDefault();
    goTo(state.activeCardIndex + 1);
  } else if (key === " " && !event.target.closest("button, a")) {
    event.preventDefault(); // stop page scroll
    flipCard(); // focused buttons already handle Space themselves
  } else if (key === "s") {
    toggleStar();
  } else if (["1", "2", "3", "4"].includes(key)) {
    rateCard(Object.keys(INTERVAL_DAYS)[key - 1]);
  }
}

// ---------- Helpers ----------
function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function applySearch() {
  query = searchInput.value.trim().toLowerCase();
  state.activeCardIndex = 0;
  renderStudy();
}

function setCollapsed(collapsed) {
  document.body.classList.toggle("collapsed", collapsed);
  const button = $("#collapse-btn");
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";
  button.textContent = collapsed ? "»" : "«";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.setAttribute("aria-expanded", String(!collapsed));
  try {
    localStorage.setItem("flashcards-collapsed", String(collapsed));
  } catch {
    // the preference is optional
  }
}

function trapFocus(event) {
  if (event.key !== "Tab") return;
  const items = event.currentTarget.querySelectorAll("input, textarea, button");
  const first = items[0];
  const last = items[items.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

// ---------- Events (bound once) ----------
$("#new-deck-btn").addEventListener("click", () => openDeckDialog());
$("#edit-deck-btn").addEventListener("click", () => openDeckDialog(getActiveDeck()));
$("#delete-deck-btn").addEventListener("click", deleteDeck);
$("#new-card-btn").addEventListener("click", () => openCardDialog());
$("#edit-card-btn").addEventListener("click", () => openCardDialog(getCurrentCard()));
$("#delete-card-btn").addEventListener("click", deleteCard);
$("#deck-form").addEventListener("submit", saveDeck);
$("#card-form").addEventListener("submit", saveCard);

cardEl.addEventListener("click", flipCard);
$("#flip-btn").addEventListener("click", flipCard);
$("#star-btn").addEventListener("click", toggleStar);
$("#fullscreen-btn").addEventListener("click", toggleFullscreen);
$("#prev-btn").addEventListener("click", () => goTo(state.activeCardIndex - 1));
$("#next-btn").addEventListener("click", () => goTo(state.activeCardIndex + 1));
$("#shuffle-btn").addEventListener("click", shuffleCards);
$("#collapse-btn").addEventListener("click", () => setCollapsed(!document.body.classList.contains("collapsed")));
$$("[data-rating]").forEach((b) => b.addEventListener("click", () => rateCard(b.dataset.rating)));
$$("[data-filter]").forEach((b) =>
  b.addEventListener("click", () => {
    filter = b.dataset.filter;
    state.activeCardIndex = 0;
    render();
  }),
);
searchInput.addEventListener("input", debounce(applySearch, 300));
document.addEventListener("keydown", handleShortcuts);

for (const dialog of [deckDialog, cardDialog]) {
  dialog.addEventListener("keydown", trapFocus);
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
}

// Enter saves; Shift+Enter adds a new line
for (const textarea of [frontInput, backInput]) {
  textarea.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      textarea.form.requestSubmit();
    }
  });
}

function openDeckMenu(anchor, deckId) {
  menuDeckId = deckId;
  deckMenu.showPopover();
  const box = anchor.getBoundingClientRect();
  deckMenu.style.left = `${Math.max(8, Math.min(box.left, innerWidth - deckMenu.offsetWidth - 8))}px`;
  deckMenu.style.top = `${Math.max(8, Math.min(box.bottom + 4, innerHeight - deckMenu.offsetHeight - 8))}px`;
  $("#menu-rename").focus();
}

function selectDeck(id) {
  if (id !== state.activeDeckId) setActiveDeck(id);
  render();
  persist();
}

deckList.addEventListener("click", (event) => {
  const more = event.target.closest(".deck-more");
  if (more) return openDeckMenu(more, more.dataset.menu);

  const button = event.target.closest(".deck-btn");
  if (!button) return;
  selectDeck(button.dataset.id);
  deckList.querySelector('[aria-current="true"]').focus();
});

// right-click (or the keyboard menu key) on a deck opens the same menu
deckList.addEventListener("contextmenu", (event) => {
  const button = event.target.closest(".deck-btn");
  if (!button) return;
  event.preventDefault();
  openDeckMenu(button, button.dataset.id);
});

$("#menu-rename").addEventListener("click", () => {
  deckMenu.hidePopover();
  selectDeck(menuDeckId);
  openDeckDialog(getActiveDeck());
});
$("#menu-delete").addEventListener("click", () => {
  deckMenu.hidePopover();
  selectDeck(menuDeckId);
  deleteDeck();
});

$$("[data-rating]").forEach((button) => {
  button.querySelector("small").textContent = intervalLabel(INTERVAL_DAYS[button.dataset.rating]);
});

try {
  setCollapsed(localStorage.getItem("flashcards-collapsed") === "true");
} catch {
  setCollapsed(false);
}
render();
