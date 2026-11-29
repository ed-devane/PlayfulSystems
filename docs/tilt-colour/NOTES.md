# Tilt Colour: notes

A demo. A phone is the sensor; a laptop on a projector shows a full screen of
colour. Rolling the phone left and right moves through the colour wheel.

- Screen (laptop): https://ed-devane.github.io/PlayfulSystems/tilt-colour/
- Phone: scan the QR code on that page.

## The mapping

| Phone | Colour |
|---|---|
| Far left (80° or more) | Red |
| Left 53° | Yellow |
| Left 27° | Green |
| Flat | Cyan |
| Right 27° | Blue |
| Right 53° | Magenta |
| Far right (80° or more) | Red |

The same angle always gives the same colour. Hold the phone flat, screen up. With
the phone held upright, the roll reading becomes jumpy.

## Decisions (29 Nov 2026)

- Built because getting the Smart Contact Mic board to behave over a hotspot was
  not a good use of demo time. No board is involved here.
- Roll left to right was chosen over a joystick style, or adding brightness.
- Lives in this repository and is published with GitHub Pages, because phones only
  give tilt readings to `https` pages.
- Phone and laptop talk through a free public relay (`broker.hivemq.com`), so they
  can be on different networks. Both need internet. There are no guarantees, and
  anyone who knows the channel code can change the colour.
- Use one phone at a time: two phones on one code would fight over the colour.

## Files

```
index.html, screen.js   the laptop page
phone.html, phone.js    the phone page
mapping.js              tilt to colour
config.js               settings (range, smoothing, timings)
link.js                 messages between the two, through the relay
wake.js                 stops the screens sleeping
styles.css
tests/mapping.test.mjs  automatic checks
```
