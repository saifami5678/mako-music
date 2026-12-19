# Mako Music

A music studio that composes and performs original orchestral pieces in the spirit of hand-painted animated films. It runs entirely in your browser: no account, no API key, no server, no build step.

## Run it

**From GitHub (nothing to install).**

1. Put this folder in a GitHub repository. In GitHub Desktop: **File > Add local repository**, choose this folder, accept the offer to create a repository, then **Publish repository**.
2. On github.com open the repository, go to **Settings > Pages**, set **Source** to *Deploy from a branch*, choose `main` and `/ (root)`, and press **Save**.
3. After a minute or two the studio is live at `https://<your-username>.github.io/<repository-name>/`.

On a free GitHub plan, Pages needs the repository to be public.

**From your computer.** Download or clone the repository and double-click `index.html`. It works offline (only the two web fonts need a connection).

Use a current version of Chrome, Edge or Firefox. Safari needs version 18.4 or later.

## What it does

- **Nine scenes**, each with its own harmony, rhythm, orchestration, background sound and painted backdrop.
- **Composes like a composer.** It writes a theme from a short motif, remembers the motif, answers it, adds a second theme and a countermelody, builds to a climax (often in a new key) and comes home quietly.
- **Performs like players.** Tempo breathes with the phrase, dynamics rise and fall, and no two notes land exactly alike.
- **Real instruments.** Recorded grand piano, string sections, solo violin, flute, oboe, clarinet, horn, harp, timpani and percussion, in a concert hall reverb. The celesta and accordion are generated.
- **You stay in charge.** Choose length, ensemble, key, tempo and soloist. Rewrite only the melody, harmony or orchestration. Tap in your own tune and it grows a piece from it. Mix every group, then download WAV, OGG, MIDI or separate stems.
- **Every piece is repeatable.** The same settings always produce the same music, so a saved piece or a shared link is only a few characters long.

## Files

| Path | What it is |
| --- | --- |
| `index.html`, `css/`, `js/app.js` | The studio page |
| `js/theory.js`, `js/scenes.js`, `js/composer.js` | Chords and scales, the nine scene recipes, the composer |
| `js/engine.js`, `js/dsp.js`, `js/midi.js` | Sampler and mixer, loudness and file export, MIDI |
| `js/painter.js` | The painted backdrops |
| `sounds/` | Instrument recordings, compressed |
| `tests/` | `node tests/composer.test.js` checks the composer on every scene |

## Credits

- **Salamander Grand Piano V3** by Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), from [sfzinstruments/SalamanderGrandPiano](https://github.com/sfzinstruments/SalamanderGrandPiano). Changed here: a selection of notes was trimmed, levelled, retuned and compressed.
- **VSCO 2 Community Edition** by Versilian Studios, [CC0](https://creativecommons.org/publicdomain/zero/1.0/), from [sgossner/VSCO-2-CE](https://github.com/sgossner/VSCO-2-CE). Changed here: a selection was trimmed, levelled, looped and compressed.

The music is original and generated in a general style. This project is not connected to or endorsed by Studio Ghibli or any composer.
