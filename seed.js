// Built-in decks. They are restored on every page load if missing.
// IDs are fixed, so ratings and stars are kept between visits.
// Raise SEED_VERSION after changing questions to update saved copies.
const SEED_VERSION = 3;

const JS_QUESTIONS = [
  [
    "What are the data types in JavaScript?",
    "“Seven primitives, plus objects.”\nstring, number, bigint, boolean, undefined, null, symbol.\nArrays and functions are objects.",
  ],
  [
    "What is the difference between var, let and const?",
    "“const by default, let if it changes, avoid var.”\n• var: function scope\n• let and const: block scope\n• const blocks reassignment, not mutation",
  ],
  [
    "What is the difference between == and ===?",
    '“Use ===, because == converts types first.”\n0 == "" → true\n0 === "" → false\nHandy exception: x == null checks null and undefined.',
  ],
  [
    "What is the difference between null and undefined?",
    "“undefined is by default, null is on purpose.”\n• undefined: nothing assigned yet\n• null: I set it to “no value”",
  ],
  [
    "What are truthy and falsy values?",
    '“An empty array is truthy.”\nFalsy: false, 0, -0, 0n, "", null, undefined, NaN.\nCheck arr.length instead.',
  ],
  [
    "What is type coercion?",
    '“Plus joins strings, minus does math.”\n"5" + 1 → "51"\n"5" - 1 → 4\nThis is type coercion.',
  ],
  [
    "What does typeof null return?",
    "“It returns object, an old bug.”\nIt stays for backward compatibility.\nCheck with value === null.",
  ],
  ["What is NaN and how do you check for it?", "“Number.isNaN, because NaN never equals itself.”\nNaN === NaN → false"],
  // Scope and functions
  [
    "What is scope?",
    "“Scope is where a variable is visible.”\nGlobal, module, function, block.\nInner code sees outer variables, not the reverse.",
  ],
  [
    "What is hoisting?",
    "“Declarations are registered before code runs.”\n• var: undefined\n• let / const: ReferenceError\n• function declaration: works",
  ],
  [
    "What is the Temporal Dead Zone?",
    "“The zone before let or const is initialized.”\nIt starts when the block starts.\nAccess there throws ReferenceError, which catches bugs early.",
  ],
  [
    "What is a closure?",
    "“A function that remembers its outer variables.”\nEven after the outer function returns.\nUses: private state, event handlers, debounce.",
  ],
  [
    "What is a higher-order function?",
    "“It takes a function or returns one.”\narr.map(x => x * 2)\nAlso filter, reduce, setTimeout.",
  ],
  [
    "What is the difference between arrow and regular functions?",
    "“When I need my own this.”\nObject methods and constructors.\nArrows have no own this or arguments, and no new.",
  ],
  [
    "What is an IIFE?",
    "“A function that runs immediately.”\n(() => { ... })()\nIt keeps variables private. Modules do this job today.",
  ],
  [
    "What is a callback function?",
    '“A function you hand over to be called.”\nbutton.addEventListener("click", save)\nIt can run now or later.',
  ],
  [
    "What is a pure function?",
    "“Same input, same output, no side effects.”\nIt is easy to test, reuse and reason about.",
  ],
  ["What is currying?", "“One argument at a time.”\nconst add = a => b => a + b;\nadd(2)(3) // 5"],
  // this, objects, prototypes
  [
    "How does the this keyword work?",
    "“this depends on how a function is called.”\n• obj.fn(): obj\n• new: the new object\n• call / apply / bind: your value\n• arrow: outer this",
  ],
  [
    "What is the difference between call, apply and bind?",
    "“Call: commas. Apply: array. Bind: later.”\ncall and apply run now.\nbind returns a new function.",
  ],
  [
    "What is prototypal inheritance?",
    "“Objects inherit from objects.”\nA missing property is looked up the prototype chain until null.",
  ],
  [
    "What are classes in JavaScript?",
    "“Cleaner syntax over prototypes.”\nconstructor, extends, super, static and #private fields.",
  ],
  [
    "What does the new keyword do?",
    "“Create, link, run, return.”\n1. Create an object\n2. Link the prototype\n3. Run with this\n4. Return it, unless the function returns an object",
  ],
  [
    "What is the difference between a shallow and a deep copy?",
    "“It was a shallow copy.”\n{...obj} shares nested objects.\nUse structuredClone(obj) for a deep copy.",
  ],
  [
    "What is the difference between passing by value and by reference?",
    "“Primitives copy the value, objects copy the reference.”\nStrictly, JS always passes by value: for objects, that value is a reference.",
  ],
  [
    "What is the difference between const and Object.freeze?",
    "“Yes. const locks the variable, not the value.”\nObject.freeze blocks changes, but only at the top level.",
  ],
  // Arrays and ES6+
  [
    "What is the difference between map and forEach?",
    "“map when I need a new array.”\nforEach is for side effects and returns undefined.",
  ],
  [
    "What do filter and reduce do?",
    "“Filter, then reduce.”\norders.filter(o => o.paid)\n  .reduce((sum, o) => sum + o.total, 0)",
  ],
  [
    "What is the difference between slice and splice?",
    "“Slice copies, splice changes.”\nslice leaves the original alone.\nsplice removes or inserts in place.",
  ],
  [
    "What is the difference between spread and rest operators?",
    "“Spread expands, rest collects.”\nSpread: [...a, ...b]\nRest: function f(...args)",
  ],
  ["What is destructuring?", "“Destructuring.”\nconst { name, address: { city } } = user;"],
  [
    "What is the difference between ?? and ||?",
    "“Use ?? instead of ||.”\n|| replaces any falsy value.\n?? replaces only null and undefined.",
  ],
  ["What is optional chaining?", '“Optional chaining.”\nuser?.address?.city ?? "Unknown"'],
  [
    "What are Map and Set?",
    "“Map for any key, Set for unique values.”\nBoth have size and fast lookup.\n[...new Set(arr)] removes duplicates.",
  ],
  [
    "What is the difference between import and require?",
    "“import is the standard, require is CommonJS.”\n• import: static, allows tree shaking\n• require: loads at runtime, classic Node",
  ],
  // Async
  [
    "Is JavaScript single-threaded?",
    "“Yes, one call stack.”\nThe browser or Node does the waiting and queues the callbacks.",
  ],
  [
    "What is the event loop?",
    "“Stack first, then all microtasks, then one task.”\nThis repeats, so the page stays responsive.",
  ],
  [
    "What is the difference between microtasks and macrotasks?",
    "“Microtasks go first.”\n• Microtasks: promise callbacks\n• Macrotasks: setTimeout, events\nOrder: sync, Promise, timeout.",
  ],
  [
    "What is a Promise?",
    "“A placeholder for a future result.”\nPending → fulfilled or rejected.\nOnce settled, it never changes.",
  ],
  [
    "What is async/await?",
    "“Promises that read like normal code.”\nawait pauses only that function.\nWrap it in try/catch.",
  ],
  [
    "What is the difference between Promise.all, allSettled, race and any?",
    "“Promise.all if I need all of them.”\n• allSettled: every result\n• race: first settled\n• any: first success",
  ],
  [
    "What is callback hell?",
    "“Nested callbacks that are hard to follow.”\nWrap them in promises, then use async/await.",
  ],
  [
    "Does fetch reject on a 404 error?",
    "“No, only on network-type failures.”\nif (!res.ok) throw new Error(res.status);",
  ],
  // Browser and performance
  ["What is the DOM?", "“The page as a tree of objects.”\nJavaScript reads it, changes it and listens to events."],
  [
    "What is event bubbling and capturing?",
    "“Event bubbling.”\nCapture goes down, bubbling goes up.\nListeners use bubbling by default.",
  ],
  [
    "What is event delegation?",
    '“Event delegation.”\nOne listener on the parent, then event.target.closest("li").\nIt works for new items too.',
  ],
  [
    "What is the difference between preventDefault and stopPropagation?",
    "“One stops the action, one stops the travel.”\npreventDefault: no form submit or link jump.\nstopPropagation: parents do not get it.",
  ],
  [
    "What is the difference between localStorage, sessionStorage and cookies?",
    "“Theme in localStorage, login token in an HttpOnly cookie.”\n• localStorage: stays\n• sessionStorage: one tab\n• cookies: sent to the server",
  ],
  [
    "What is the difference between debouncing and throttling?",
    "“Debounce it.”\nDebounce: wait until typing stops.\nThrottle: at most once per interval, e.g. scroll.",
  ],
  [
    "What causes memory leaks?",
    "“Memory leaks.”\nTimers, listeners, globals, detached DOM nodes.\nCompare heap snapshots in DevTools.",
  ],
];

function addBuiltInDecks(state) {
  const id = "builtin-js";
  if (!state.decks.some((d) => d.id === id)) {
    state.decks.push({ id, name: "JavaScript Interview", createdAt: Date.now() });
    state.cardsByDeckId[id] = [];
  }
  const existing = new Map(state.cardsByDeckId[id].map((c) => [c.id, c]));
  JS_QUESTIONS.forEach(([front, back], i) => {
    const cardId = `${id}-${i + 1}`;
    const card = existing.get(cardId);
    const content = { front, back, seedVersion: SEED_VERSION, updatedAt: Date.now() };
    if (!card) state.cardsByDeckId[id].push({ id: cardId, ...content });
    else if ((card.seedVersion ?? 1) < SEED_VERSION) Object.assign(card, content); // keeps rating and star
  });
  state.activeDeckId ??= id;
  return state;
}
