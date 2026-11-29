// Reads lines from the thread's board over USB, using the browser's Web Serial
// (Chrome or Edge on a computer).

import { THREAD } from "./config.js";

const ours = (port) => THREAD.USB_VENDORS.includes(port.getInfo().usbVendorId);

// Must be called straight after a key press or click: the browser may ask which
// port to use. onLine gets each line; onLost is called if the board disappears.
export async function openThreadPort(onLine, onLost) {
  if (!navigator.serial) throw new Error("This browser can't use USB serial. Use Chrome or Edge.");
  const allowed = (await navigator.serial.getPorts()).filter(ours);
  const port = allowed.length === 1 ? allowed[0] : await navigator.serial.requestPort(
    { filters: THREAD.USB_VENDORS.map((usbVendorId) => ({ usbVendorId })) });
  await port.open({ baudRate: THREAD.BAUD });
  await port.setSignals({ dataTerminalReady: false, requestToSend: false }); // don't restart it

  const reader = port.readable.getReader();
  let closing = false;

  const finished = (async () => {
    const decoder = new TextDecoder();
    let buffer = "";
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const lines = (buffer + decoder.decode(value, { stream: true })).split("\n");
        buffer = lines.pop();
        for (const line of lines) onLine(line.trim());
      }
    } catch (error) {
      console.error("Reading the thread's board failed:", error);
    }
    reader.releaseLock();
    if (closing) return;
    await port.close().catch((error) => console.warn("Port already gone:", error.message));
    onLost();
  })();

  return {
    async close() {
      closing = true;
      await reader.cancel().catch(() => {}); // it may already have stopped
      await finished;
      await port.close().catch((error) => console.warn("Port already gone:", error.message));
    },
  };
}
