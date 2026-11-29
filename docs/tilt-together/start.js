// Starts a page. Browsers keep copies of files for a while, so first check that
// every one is current: otherwise an update can half-load, leaving a black screen.
// Anything that goes wrong is shown on the page.
//
// Both pages load this as "start.js?v=8". Raise that number if this file changes.

// Every script the pages use (a test checks that none is missing).
export const FILES = [
  "config.js", "room.js", "shape.js", "blob.js", "link.js", "wake.js",
  "zones.js", "sound.js",
  "pitch.js", "mic.js", "flute.js",
  "phrase.js", "store.js", "duo.js",
  "thread.js", "serial.js", "thread-box.js",
  "screen.js", "phone.js",
];

function showProblem(message) {
  console.error(message);
  const bar = document.getElementById("problem");
  bar.textContent = `Something went wrong: ${message}. Check the internet and reload.`;
  bar.hidden = false;
}

export async function start(main) {
  window.addEventListener("error", (event) => showProblem(event.message));
  window.addEventListener("unhandledrejection", (event) => {
    showProblem(event.reason?.message ?? String(event.reason));
  });

  // With no internet this check fails quietly and the saved copies are used.
  await Promise.all(FILES.map((file) =>
    fetch(`./${file}`, { cache: "no-cache" }).then((reply) => reply.text()).catch(() => {})));

  try {
    await import(`./${main}`);
  } catch (error) {
    showProblem(`the page did not start (${error.message})`);
  }
}
