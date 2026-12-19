# Interactive Sanskrit Alphabet Tutor

## [🚀 Launch the Live Writing Tutor lab1 ](https://budhisagar.github.io/interactive-sanskrit-alphabet-tutor/lab1/)

> Click to watch letters and numbers being written, listen to pronunciations, and practise with your own voice recordings.

Interactive alphabet practice with handwriting animation, browser text-to-speech,
microphone recording, MP3 upload, English alphabets, and English/Hindi numbers.

## Features

- Play a learning set automatically, three times per character, then continue.
- Choose an installed TTS voice or use a recorded pronunciation/MP3.
- Recordings are saved in the browser's IndexedDB, then can be downloaded for
  inclusion in this repository.
- Add committed audio under `lab1/audio/` and map it in the matching
  `lab1/language-data/*.js` file.

## Reusable architecture

- Language packs only provide text, pronunciation, audio, and display sections.
- `lab1/writing-animator.js` contains the reusable object-oriented
  `WritingAnimator` used by every pack and by custom pasted text.
- Shared animation timing and ink settings live in
  `AlphabetData.writingAnimation`; future languages do not need another animation
  implementation.

See [lab1/audio/README.md](lab1/audio/README.md) for the GitHub audio workflow.
