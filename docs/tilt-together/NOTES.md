# Tilt Together: notes

The multi-person version of [Tilt Colour](../tilt-colour/NOTES.md). Everyone shapes
**two blobs** on a projector from their own phone.

- Screen (laptop): https://ed-devane.github.io/PlayfulSystems/tilt-together/
- Phones: scan the QR code on that page.

## The idea

There are **two blobs**. Each person is given one control on one blob, and a colour,
automatically. Their phone shows the colour but **not** the control or the blob:
they find out by moving and watching the screen.

- **Joining:** if the blobs overlap for more than 1 second, they become one. The
  joined blob follows everyone: people with the same control are averaged.
- **Splitting:** a flute note held for 2 seconds splits them. They are pushed apart,
  and can't rejoin for 4 seconds (plus the 1 second of overlap).
- Settings are `PAIR` in `config.js`.

## QR code

The large code stays in the middle of the screen until **10 people** are joined, then
shrinks to the bottom right corner. The blobs move and play behind it meanwhile.
With fewer than 10, press **Q** to hide it. The number is `QR_BIG_UNTIL` in `config.js`.

## Starting afresh

To disconnect everyone, raise `ROUND` in `config.js` by one and publish. When the
laptop page is reloaded it makes a new QR code, and old phones are no longer heard.

## Sound

The screen is a grid, 5 across and 4 down. A saw wave plays while the **middle of
a blob** is in one of four zones, fading in over 200 ms and out over 600 ms.

| Zone | Grid squares | Note |
|---|---|---|
| Top middle | Column 3, top row | G2 |
| Middle left | Column 1, both middle rows | D2 |
| Middle right | Column 5, both middle rows | E2 |
| Bottom middle | Column 3, bottom row | C2 |

Notes are from C major pentatonic. With four rows there is no single middle row,
so the side zones cover both middle ones. The zones are not drawn on screen: the
group finds them. Two blobs in different zones play two sounds at once.

Press **L** to mute all zone sounds (loops and notes), and again to bring them back.
The thread still sounds. Reloading the page turns them on again.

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
- With the microphone on, the blobs show even before anyone has joined.
- Which note is played makes no difference. Holding one for 2 seconds splits a
  joined blob.

### Recording phrases for the zones

With the microphone on (M), press a number to record, and a number again to stop
(or it stops after 20 seconds).

| Key | Zone |
|---|---|
| 1 | Top middle |
| 2 | Middle right |
| 3 | Bottom middle |
| 4 | Middle left |

The phrase replaces that zone's saw wave note. It loops while a blob is there,
starting from the beginning each time. Silence is trimmed and the level evened out.
Recording again replaces it. Zones go quiet during a recording.

Phrases are saved **only in this browser on this laptop** (they survive a reload),
and are not uploaded anywhere.

## Conductive thread

Press **T** on the laptop page to connect the thread (ESP32 plugged into the laptop;
firmware and wiring in [`thread-touch/`](../../thread-touch/NOTES.md)). Chrome asks
which port the first time. Close any serial monitor first.

- The harder or wider the touch, the **higher the note**: E minor pentatonic from
  E3 to E5, played by the laptop. A box in the bottom left shows the note and %.
- Notes start at a 3% fall and reach the top just under 50%, so a hand **near** the
  snare drum can play them. Higher notes have **wider bands** (2% for the lowest,
  about 6.5% for the highest), because the reading changes faster as a hand gets
  close. `THREAD` in `config.js` sets this.
- Not yet decided: whether it should affect the blobs. Sound from speakers may reach
  the flute microphone and be heard as flute.

## Facilitator's key (don't project this)

| Phone shows | Blob (starts) | Controls | Movement |
|---|---|---|---|
| Blue | 1 (left) | Side to side | Roll left or right |
| Green | 1 (left) | Up and down | Tip: top edge away is up |
| Pink | 1 (left) | Colour | Roll left or right |
| Orange | 1 (left) | Size | Tip: top edge towards you is bigger |
| Purple | 1 (left) | Stretch | Roll left is tall, right is wide |
| Yellow | 2 (right) | Side to side | Roll left or right |
| Red | 2 (right) | Up and down | Tip: top edge away is up |
| Turquoise | 2 (right) | Colour | Roll left or right |
| Grey | 2 (right) | Size | Tip: top edge towards you is bigger |
| Brown | 2 (right) | Stretch | Roll left is tall, right is wide |

- Jobs are picked **at random**, keeping the blobs even. Side to side and up and
  down are handed out first, so a small group can still steer.
- With 10 people each has their own control. More than 10 share, and are averaged.
- A job nobody has rests in the middle. A blob grows a little with each person.
- A phone not heard for 6 seconds drops out. Coming back within 10 minutes (same
  tab) gives the same job, as long as the laptop page hasn't been reloaded.

## Decisions (29 Nov 2026)

- At first one shared blob. Changed to two, with five controls each, because ten
  people sharing six controls felt confusing.
- Softness was dropped as a phone control, since the flute now controls the blur.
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
duo.js                  joining and splitting the two blobs
serial.js, thread.js    reading the thread over USB, and turning it into notes
thread-box.js           the thread box on screen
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
