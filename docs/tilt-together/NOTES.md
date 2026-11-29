# Tilt Together: notes

The multi-person version of [Tilt Colour](../tilt-colour/NOTES.md). Everyone shapes
**one blob** on a projector from their own phone.

- Screen (laptop): https://ed-devane.github.io/PlayfulSystems/tilt-together/
- Phones: scan the QR code on that page.

## The idea

Each person is given a job and a colour automatically. Their phone shows the colour
but **not** the job: they find out by moving and watching the screen.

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
start.js, wake.js       loading current files; keeping screens awake
styles.css
tests/                  automatic checks
```

After changing `styles.css` or `start.js`, raise its `?v=` number in both HTML files.
