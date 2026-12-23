# Red Monster

One line: a black monster climbs out of a black sheet into a red sky, higher for every
day you show up.

Chosen by the owner over Fight Poster and Quiet Dojo. The subject is Godzilla film
posters: flat red, solid black, very heavy Japanese poster type. Most training apps are
dark grey with a neon accent, so the red ground is the deliberate break.

## Colour

| Token | Value | Job | Contrast |
|---|---|---|---|
| `--sky` | `#a60419` | The red field behind the monster, matched to the art | bone 6.7 |
| `--ink` | `#0b0506` | The sheet that holds all work, same black as the monster | bone 17.0 |
| `--bone` | `#f6e9e2` | Text on both | |
| `--ash` | `#b9a29c` | Quiet text on ink | 8.4 |
| `--fire` | `#ff4a4f` | Marks and links on ink | 6.1 |
| `--press` | `#c00a20` | Main button | bone 5.4 |
| `--field` | `#190e0f` | Inputs and solid things in figures | ash 7.8 |
| `--edge` | `#7d625d` | Borders of inputs and buttons | 3.6 on ink |
| `--dim` | `#8a6f69` | The far arm and leg of a figure | 4.4 on ink |

Black text on the red fails (2.5), so text on red is always bone.

## Type

- Numbers and headings: **Dela Gothic One** (SIL Open Font License, self-hosted).
- Everything else: **Zen Kaku Gothic New** 400 and 700 (SIL Open Font License, self-hosted).
- Scale: 14, 16, 20, 32, then one huge number per view. Changing numbers use fixed width.

## Layout

Five tabs: Train, Speak, Learn, Eat, You. On a phone they sit at the bottom as icon and word, and a
red tile slides to the open one. A button is only on screen when pressing it does something. One job is on screen at a time, and finishing it
offers the next one.

    phone                    desktop
    +----------------+       +-----------+--------------+
    | 12 days  (sky) |       | 12        | tabs         |
    |     monster    |       | days      +--------------+
    +----------------+       |           | current job  |
    | current job    |       |  monster  | the rest     |
    | the rest       |       |           |              |
    | tabs           |       +-----------+--------------+
    +----------------+

On a phone only Train shows the red sky. Spacing on a 4px scale. Corners are square: the
poster has no rounded shapes.

## Motion

- Signature: the monster rises with the streak, fully up at 30 days.
- Stick figures loop, because the movement is the lesson. Arms and legs keep their length.
- Buttons press to 0.98 in 120ms. Nothing else moves by itself.
- Reduced motion: the monster is simply at its height, and figures show start and end.

## Art

The monster and icon are cut from Godzilla Minus One key art, for private use only.
Replace both before the repo or the app is ever made public.
