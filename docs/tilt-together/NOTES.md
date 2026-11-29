# Tilt Together: notes

The multi-person version of [Tilt Colour](../tilt-colour/NOTES.md). Everyone shapes
**one blob** on a projector from their own phone.

- Screen (laptop): https://ed-devane.github.io/PlayfulSystems/tilt-together/
- Phones: scan the QR code on that page.

## The idea

Each person is given a job and a colour automatically. Their phone shows the colour
but **not** the job: they find out by moving and watching the screen.

## QR code

The large code stays in the middle of the screen until **10 people** are joined, then
shrinks to the bottom right corner. The blob moves and plays behind it meanwhile.
With fewer than 10, press **Q** to hide it. The number is `QR_BIG_UNTIL` in `config.js`.

## Starting afresh

To disconnect everyone, raise `ROUND` in `config.js` by one and publish. When the
laptop page is reloaded it makes a new QR code, and old phones are no longer heard.

## Sound

The screen is a grid, 5 across and 4 down. A saw wave plays while the **middle of
the blob** is in one of four zones, fading in over 200 ms and out over 600 ms.

| Zone | Grid squares | Note |
|---|---|---|
| Top middle | Column 3, top row | G2 |
| Middle left | Column 1, both middle rows | D2 |
| Middle right | Column 5, both middle rows | E2 |
| Bottom middle | Column 3, bottom row | C2 |

Notes are from C major pentatonic. With four rows there is no single middle row,
so the side zones cover both middle ones. The zones are not drawn on screen: the
group finds them. Left and right need two people; top and bottom need a third.

**Click the laptop page once** or the browser keeps it silent. Sound comes from the
laptop. Settings are in `config.js`.

## Flute

Press **M** on the laptop page to listen to the flute: a box in the top left shows
the note, its pitch, a level bar and which input is in use. Press M again to stop.
The browser asks for microphone permission the first time.

- Flute microphone into **input 1** of the Behringer UMC 1820.
- Set the gain so the level bar moves well when playing and drops when silent.
- It follows **one note at a time**. Keep speakers away from the flute's microphone.
- The pitch method is adapted from a participant's (Tina's) "Sound to Notes"
  recording analyser, made with ChatGPT. Settings are `MIC` in `config.js`.
- **Louder playing makes the blob bigger and brings it into focus:** quiet leaves it blurred, loud shows
  the shape underneath with a crisp edge. The phones' controls work as before, so
  stretch and size show up clearly in the sharp shape. Adjust with the interface's
  gain, or `LOUDNESS` in `config.js`.
- **Rings of colour** move out from the middle, tracing fades and wobbles in the
  sound over the last 1.2 seconds. The hue the phones choose is still the starting
  point; in silence it is the only colour. Strength is `RINGS` in `config.js`.
- With the microphone on, the blob shows even before anyone has joined.
- The notes (pitch) don't affect the blob.

### Recording phrases for the zones

With the microphone on (M), press a number to record, and a number again to stop
(or it stops after 20 seconds).

| Key | Zone |
|---|---|
| 1 | Top middle |
| 2 | Middle right |
| 3 | Bottom middle |
| 4 | Middle left |

The phrase replaces that zone's saw wave note. It loops while the blob is there,
starting from the beginning each time. Silence is trimmed and the level evened out.
Recording again replaces it. Zones go quiet during a recording.

Phrases are saved **only in this browser on this laptop** (they survive a reload),
and are not uploaded anywhere.

## Facilitator's key (don't project this)

Jobs are handed out in this order, then round again.

| Order | Phone shows | Controls | Movement |
|---|---|---|---|
| 1 | Pink | Blob's colour | Roll left or right |
| 2 | Blue | Side to side | Roll left or right |
| 3 | Green | Up and down | Tip: top edge away is up |
| 4 | Orange | Size | Tip: top edge towards you is bigger |
| 5 | Purple | Stretch | Roll left is tall, right is wide |
| 6 | Yellow | Softness | Roll left is solid, right is hazy |

- People sharing a job are **averaged**, so they have to cooperate.
- A job nobody has rests in the middle.
- The blob grows a little with each person.
- A phone not heard for 6 seconds drops out. Coming back within 10 minutes (same
  tab) gives the same job, as long as the laptop page hasn't been reloaded.

## Decisions (29 Nov 2026)

- One shared blob, not one each.
- Jobs and colours are assigned automatically, so discovering your effect is part
  of the activity.
- A separate page, so the single-phone Tilt Colour demo keeps working.
- Same free public relay (`broker.hivemq.com`). Each phone sends at most 10 times a
  second. Not yet tried with a room full of phones.

## Files

```
index.html, screen.js   the laptop page
phone.html, phone.js    the phone page
config.js               jobs, colours and settings
room.js                 who has joined, their jobs, and the averages
shape.js                what each job does to the blob, and how it moves
blob.js                 drawing it
link.js                 messages through the relay
zones.js, sound.js      where the notes are, and playing them
mic.js, pitch.js        listening to the flute and naming the note
flute.js                the flute box on screen, and recording
phrase.js, store.js     tidying recordings, and keeping them in the browser
start.js, wake.js       loading current files; keeping screens awake
styles.css
tests/                  automatic checks
```

After changing `styles.css` or `start.js`, raise its `?v=` number in both HTML files.
