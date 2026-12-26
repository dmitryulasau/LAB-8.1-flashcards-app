const state = {
  decks: [],
  cardsByDeckId: {},
  activeDeckId: null,
};

const $ = (selector) => document.querySelector(selector);

const deckList = $("#deck-list");
const dialog = $("#deck-dialog");
const form = $("#deck-form");
const nameInput = $("#deck-name");
const errorText = $("#deck-error");

let editingDeckId = null; // null means we're creating

const getActiveDeck = () => state.decks.find((d) => d.id === state.activeDeckId);

// ---------- Rendering ----------
function renderDeckList() {
  const items = state.decks.map((deck) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn deck-btn";
    button.dataset.id = deck.id;
    button.textContent = deck.name; // textContent prevents HTML injection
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

function renderMain() {
  const deck = getActiveDeck();
  $("#deck-title").textContent = deck ? deck.name : "No deck selected";
  $("#deck-actions").hidden = !deck;
  document
    .querySelectorAll(".main .toolbar > :is(input, button), #card, .controls button")
    .forEach((el) => (el.disabled = !deck));
}

function render() {
  renderDeckList();
  renderMain();
}

// ---------- Deck actions ----------
function openDeckDialog(deck = null) {
  editingDeckId = deck?.id ?? null;
  $("#deck-dialog-title").textContent = deck ? "Edit Deck" : "New Deck";
  nameInput.value = deck?.name ?? "";
  errorText.textContent = "";
  nameInput.removeAttribute("aria-invalid");
  dialog.showModal();
}

function saveDeck(event) {
  event.preventDefault();
  const name = nameInput.value.trim();

  if (!name) {
    errorText.textContent = "Please enter a deck name.";
    nameInput.setAttribute("aria-invalid", "true");
    nameInput.focus();
    return;
  }

  if (editingDeckId) {
    state.decks.find((d) => d.id === editingDeckId).name = name;
  } else {
    const deck = { id: crypto.randomUUID(), name, createdAt: Date.now() };
    state.decks.push(deck);
    state.cardsByDeckId[deck.id] = [];
    state.activeDeckId = deck.id;
  }

  dialog.close();
  render();
}

function deleteDeck() {
  const deck = getActiveDeck();
  if (!deck || !confirm(`Delete "${deck.name}" and all its cards?`)) return;

  state.decks = state.decks.filter((d) => d.id !== deck.id);
  delete state.cardsByDeckId[deck.id];
  state.activeDeckId = state.decks[0]?.id ?? null;
  render();
  $("#new-deck-btn").focus();
}

// Keep Tab inside the dialog
function trapFocus(event) {
  if (event.key !== "Tab") return;
  const items = [...dialog.querySelectorAll("input, button")];
  const first = items[0];
  const last = items.at(-1);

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
form.addEventListener("submit", saveDeck);
dialog.addEventListener("keydown", trapFocus);
dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());

deckList.addEventListener("click", (event) => {
  const button = event.target.closest(".deck-btn");
  if (!button) return;
  state.activeDeckId = button.dataset.id;
  render();
  deckList.querySelector('[aria-current="true"]').focus(); // re-render drops focus
});

render();
