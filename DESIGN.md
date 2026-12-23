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

Black text on the red fails (2.5), so text on red is always bone.

## Type

- Numbers and headings: **Dela Gothic One** (SIL Open Font License, self-hosted).
- Everything else: **Zen Kaku Gothic New** 400 and 700 (SIL Open Font License, self-hosted).
- Scale: 14, 16, 20, 32, then one huge number per view. Changing numbers use fixed width.

## Layout

    phone                    desktop
    +----------------+       +-----------+--------------+
    | 12 days  (sky) |       | 12        | Upper body   |
    |     monster    |       | days      | current move |
    +----------------+       |  monster  | the rest     |
    | current move   |       |           | quests       |
    | the rest       |       +-----------+--------------+
    +----------------+

Spacing on a 4px scale. Corners are square: the poster has no rounded shapes.

## Motion

- Signature: the monster rises with the streak, fully up at 30 days.
- Buttons press to 0.98 in 120ms. Nothing else moves by itself.
- Reduced motion: the monster is simply at its height.

## Art

The monster and icon are cut from Godzilla Minus One key art, for private use only.
Replace both before the repo or the app is ever made public.
