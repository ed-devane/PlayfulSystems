// The link between phones and laptop, through the public relay. Needs mqtt.js
// loaded by the page. It reconnects by itself.
//
//   playfulsystems/<channel>/together/tilt    from each phone: "id roll pitch"
//   playfulsystems/<channel>/together/screen  from the laptop: {"id": job number}

import { SETTINGS } from "./config.js";

export function openLink({ channel, listen, onMessage, onState }) {
  if (typeof mqtt === "undefined") {
    onState(false, "The connection library did not load. Check the internet and reload.");
    return null;
  }
  const base = `${SETTINGS.TOPIC_ROOT}${channel}/together/`;
  const client = mqtt.connect(SETTINGS.BROKER, { reconnectPeriod: 2000 });

  client.on("connect", () => {
    console.log("Relay connected, channel", channel);
    client.subscribe(base + listen, (error) => {
      if (error) onState(false, "Could not listen on the relay: " + error.message);
      else onState(true, "Connected to the relay.");
    });
  });
  client.on("message", (topic, payload) => onMessage(payload.toString()));
  client.on("reconnect", () => onState(false, "Reconnecting to the relay..."));
  client.on("offline", () => onState(false, "No connection. Check the internet."));
  client.on("error", (error) => {
    console.warn("Relay problem:", error.message);
    onState(false, "Connection problem: " + error.message);
  });

  return {
    // Old messages are useless here, so nothing is queued while disconnected.
    send(name, text) {
      if (client.connected) client.publish(base + name, text, { qos: 0 });
    },
  };
}
