// Asks the device not to dim or sleep while the page is showing.

export function keepAwake() {
  if (!navigator.wakeLock) return;
  const ask = () => {
    if (document.visibilityState !== "visible") return;
    navigator.wakeLock.request("screen").catch((error) => {
      console.warn("Could not keep the screen awake:", error.message);
    });
  };
  document.addEventListener("visibilitychange", ask); // lost when the page is hidden
  ask();
}
