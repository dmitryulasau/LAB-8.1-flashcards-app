const state = {
  decks: [],
  cardsByDeckId: {},
  activeDeckId: null,
  activeCardIndex: 0,
};

const $ = (selector) => document.querySelector(selector);

const deckList = $("#deck-list");
const deckDialog = $("#deck-dialog");
const cardDialog = $("#card-dialog");
const nameInput = $("#deck-name");
const frontInput = $("#front-input");
const backInput = $("#back-input");
const cardEl = $("#card");

let editingDeckId = null; // null means creating
let editingCardId = null;
let shuffledIds = null; // null means original order

const getActiveDeck = () => state.decks.find((d) => d.id === state.activeDeckId);
const getCards = () => state.cardsByDeckId[state.activeDeckId] ?? [];
const getCurrentCard = () => getViewCards()[state.activeCardIndex];

// Cards in the order they're shown; never mutates the saved array
function getViewCards() {
  const cards = getCards();
  if (!shuffledIds) return cards;
  return shuffledIds.map((id) => cards.find((c) => c.id === id)).filter(Boolean);
}

// ---------- Rendering ----------
function renderDeckList() {
  const items = state.decks.map((deck) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn deck-btn";
    button.dataset.id = deck.id;
    button.textContent = deck.name;
    if (deck.id === state.activeDeckId) button.setAttribute("aria-current", "true");
    li.append(button);
    return li;
  });

  if (items.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No decks yet";
    items.push(li);
  }
  deckList.replaceChildren(...items);
}

function setFlipped(flipped) {
  cardEl.classList.toggle("is-flipped", flipped);
  $("#card-front").setAttribute("aria-hidden", String(flipped));
  $("#card-back").setAttribute("aria-hidden", String(!flipped));
}

function resetFlip() {
  cardEl.classList.add("no-anim"); // don't reveal the next answer mid-animation
  setFlipped(false);
  void cardEl.offsetWidth; // force a reflow before restoring the transition
  cardEl.classList.remove("no-anim");
}

function renderCard() {
  const deck = getActiveDeck();
  const cards = getViewCards();
  const card = getCurrentCard();
  const index = state.activeCardIndex;

  resetFlip();
  $("#card-front").textContent = card?.front ?? (deck ? "No cards yet" : "Create a deck to start");
  $("#card-back").textContent = card?.back ?? "";
  $("#card-counter").textContent = card ? `Card ${index + 1} of ${cards.length}` : "";
  $("#card-status").textContent = card ? `Front: ${card.front}` : "";
  $("#card-actions").hidden = !card;

  cardEl.disabled = !card;
  $("#flip-btn").disabled = !card;
  $("#prev-btn").disabled = !card || index === 0;
  $("#next-btn").disabled = !card || index === cards.length - 1;
  $("#shuffle-btn").disabled = cards.length < 2;
}

function renderMain() {
  const deck = getActiveDeck();
  $("#deck-title").textContent = deck ? deck.name : "No deck selected";
  $("#deck-actions").hidden = !deck;
  $("#search-input").disabled = !deck;
  $("#new-card-btn").disabled = !deck;
  renderCard();
}

function render() {
  renderDeckList();
  renderMain();
}

function setActiveDeck(id) {
  state.activeDeckId = id;
  state.activeCardIndex = 0;
  shuffledIds = null;
}

// ---------- Deck actions ----------
function openDeckDialog(deck = null) {
  editingDeckId = deck?.id ?? null;
  $("#deck-dialog-title").textContent = deck ? "Edit Deck" : "New Deck";
  nameInput.value = deck?.name ?? "";
  $("#deck-error").textContent = "";
  deckDialog.showModal();
}

function saveDeck(event) {
  event.preventDefault();
  const name = nameInput.value.trim();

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
}

function deleteDeck() {
  const deck = getActiveDeck();
  if (!deck || !confirm(`Delete "${deck.name}" and all its cards?`)) return;

  state.decks = state.decks.filter((d) => d.id !== deck.id);
  delete state.cardsByDeckId[deck.id];
  setActiveDeck(state.decks[0]?.id ?? null);
  render();
  $("#new-deck-btn").focus();
}

// ---------- Card actions ----------
function openCardDialog(card = null) {
  editingCardId = card?.id ?? null;
  $("#card-dialog-title").textContent = card ? "Edit Card" : "New Card";
  frontInput.value = card?.front ?? "";
  backInput.value = card?.back ?? "";
  $("#card-error").textContent = "";
  cardDialog.showModal();
}

function saveCard(event) {
  event.preventDefault();
  const front = frontInput.value.trim();
  const back = backInput.value.trim();

  if (!front || !back) {
    $("#card-error").textContent = "Please fill in both sides.";
    (front ? backInput : frontInput).focus();
    return;
  }

  const cards = getCards();
  if (editingCardId) {
    const card = cards.find((c) => c.id === editingCardId);
    Object.assign(card, { front, back, updatedAt: Date.now() });
  } else {
    const card = { id: crypto.randomUUID(), front, back, updatedAt: Date.now() };
    cards.push(card);
    shuffledIds?.push(card.id);
    state.activeCardIndex = getViewCards().length - 1; // show the new card
  }

  cardDialog.close();
  renderCard();
}

function deleteCard() {
  const card = getCurrentCard();
  if (!card || !confirm("Delete this card?")) return;

  // delete by id: the view position may differ from the saved position
  state.cardsByDeckId[state.activeDeckId] = getCards().filter((c) => c.id !== card.id);
  const count = getViewCards().length;
  state.activeCardIndex = Math.max(0, Math.min(state.activeCardIndex, count - 1));
  renderCard();
  (count ? cardEl : $("#new-card-btn")).focus();
}

// ---------- Study ----------
function flipCard() {
  const card = getCurrentCard();
  if (!card) return;
  const flipped = !cardEl.classList.contains("is-flipped");
  setFlipped(flipped);
  $("#card-status").textContent = flipped ? `Back: ${card.back}` : `Front: ${card.front}`;
}

function goTo(index) {
  if (index < 0 || index >= getViewCards().length) return;
  const focused = document.activeElement;
  state.activeCardIndex = index;
  renderCard();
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
  renderCard();
  $("#card-status").textContent = `Cards shuffled. Front: ${getCurrentCard().front}`;
}

function handleShortcuts(event) {
  if (document.querySelector("dialog[open]")) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target.closest("input, textarea")) return;

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    goTo(state.activeCardIndex - 1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    goTo(state.activeCardIndex + 1);
  } else if (event.key === " " && !event.target.closest("button")) {
    event.preventDefault(); // stop page scroll
    flipCard(); // focused buttons already handle Space themselves
  }
}

// ---------- Dialog helpers ----------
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
$("#prev-btn").addEventListener("click", () => goTo(state.activeCardIndex - 1));
$("#next-btn").addEventListener("click", () => goTo(state.activeCardIndex + 1));
$("#shuffle-btn").addEventListener("click", shuffleCards);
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

deckList.addEventListener("click", (event) => {
  const button = event.target.closest(".deck-btn");
  if (!button) return;
  setActiveDeck(button.dataset.id);
  render();
  deckList.querySelector('[aria-current="true"]').focus();
});

render();
