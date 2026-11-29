# Tilt Colour: notes

A demo. A phone is the sensor; a laptop on a projector shows a soft blob of
colour on black. Tilting the phone moves the blob and changes its colour.

- Screen (laptop): https://ed-devane.github.io/PlayfulSystems/tilt-colour/
- Phone: scan the QR code on that page.

## The mapping

Hold the phone flat, screen up. The blob rolls "downhill".

| Phone | Blob |
|---|---|
| Roll left or right | Moves left or right, and changes colour |
| Top edge tipped away | Moves up |
| Top edge raised towards you | Moves down |
| Moving quickly | Stretches, then settles with a small wobble |

| Roll | Colour |
|---|---|
| Far left (80° or more) | Red |
| Left 53° | Yellow |
| Left 27° | Green |
| Flat | Cyan |
| Right 27° | Blue |
| Right 53° | Magenta |
| Far right (80° or more) | Red |

The same angles always give the same colour and resting place. With the phone held
upright, the roll reading becomes jumpy.

## Decisions (29 Nov 2026)

- Built because getting the Smart Contact Mic board to behave over a hotspot was
  not a good use of demo time. No board is involved here.
- Roll left to right was chosen for colour, over a joystick style, or adding
  brightness.
- Then the flat full-screen colour became a blob with no edges (a Gaussian fade to
  transparent), with a highlight so it reads as round. Black background, so the
  projector adds no light around it.
- Lives in this repository and is published with GitHub Pages, because phones only
  give tilt readings to `https` pages.
- Phone and laptop talk through a free public relay (`broker.hivemq.com`), so they
  can be on different networks. Both need internet. There are no guarantees, and
  anyone who knows the channel code can move the blob.
- Use one phone at a time: two phones on one code would fight over the blob.

## Files

```
index.html, screen.js   the laptop page
phone.html, phone.js    the phone page
mapping.js              tilt to colour and position
motion.js               the springy movement
blob.js                 drawing the blob
config.js               settings (ranges, size, softness, movement, timings)
link.js                 messages between the two, through the relay
wake.js                 stops the screens sleeping
start.js                starts a page with current files; shows any problem
styles.css
tests/                  automatic checks
```

## Updating the live pages

Browsers keep files for up to 10 minutes. `start.js` checks every script is current
before starting. After changing `styles.css`, raise its `?v=` number in both HTML
files; after changing `start.js`, raise its number too.
