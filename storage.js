const STORAGE_KEY = "flashcards-app";
const STORAGE_VERSION = 1;

const emptyState = () => ({ decks: [], cardsByDeckId: {}, activeDeckId: null });

function isValid(data) {
  return (
    data?.version === STORAGE_VERSION &&
    Array.isArray(data.decks) &&
    data.decks.every(
      (deck) =>
        typeof deck?.id === "string" &&
        typeof deck.name === "string" &&
        Array.isArray(data.cardsByDeckId?.[deck.id]) &&
        data.cardsByDeckId[deck.id].every(
          (card) => typeof card?.id === "string" && typeof card.front === "string" && typeof card.back === "string",
        ),
    )
  );
}

function loadState() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return emptyState();

    const data = JSON.parse(raw);
    if (!isValid(data)) throw new Error("Invalid saved data");

    const { decks, cardsByDeckId } = data;
    const activeDeckId = decks.some((d) => d.id === data.activeDeckId) ? data.activeDeckId : (decks[0]?.id ?? null);
    return { decks, cardsByDeckId, activeDeckId };
  } catch (error) {
    console.warn("Could not load saved data:", error);
    try {
      // keep a copy so the next save doesn't destroy it
      if (raw) localStorage.setItem(`${STORAGE_KEY}-backup`, raw);
    } catch {
      // storage is unavailable; nothing to back up to
    }
    return emptyState();
  }
}

function saveState({ decks, cardsByDeckId, activeDeckId }) {
  try {
    const data = { version: STORAGE_VERSION, decks, cardsByDeckId, activeDeckId };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    console.warn("Could not save data:", error);
    return false;
  }
}
