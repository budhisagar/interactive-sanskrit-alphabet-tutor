# Interactive Sanskrit Alphabet Tutor

## [🚀 Launch the Live Writing Tutor](https://budhisagar.github.io/interactive-sanskrit-alphabet-tutor/lab1/)

> Click to watch letters and numbers being written, listen to pronunciations, and practise with your own voice recordings.

Finding high-quality alphabet lessons with accurate pronunciation—especially for
Sanskrit—is still difficult. Correct pronunciation is important because small
changes in a sound can change the learning outcome.

This open-source project aims to build, with help from the developer community, a
free, distraction-free, multilingual alphabet and pronunciation resource. Its
initial focus is Sanskrit, while its reusable design also supports other
languages, characters, words, and number systems.

The tutor includes handwriting animation, browser text-to-speech, microphone
recording, MP3 upload, English alphabets, and English/Hindi numbers.

## Learn with a familiar voice

The tutor can record pronunciation directly while practising—no separate audio
tool is required. A parent, guardian, teacher, or learner can record each
character, number, or custom word and replay it from the same screen.

These recordings are stored locally in the browser as browser data, so children
can learn with the familiar voice of someone they love and trust. Hearing a
parent or guardian may create a greater sense of comfort, closeness, confidence,
and emotional connection while practising a new language.

Local recordings remain available in that browser until the user removes them or
clears that site's browser data. They are not automatically uploaded or shared.
For wider distribution, a recording can be downloaded and then intentionally
added to the project only with the contributor's permission.

## Why contribute?

Community contributions can improve pronunciation quality without making the
experience noisy or complicated. Contributors can add:

- Accurate, clear recordings for each character or word
- New language and number packs
- Better handwriting animation, accessibility, and pronunciation guidance
- Compatible pronunciation assets in a permitted, open format

## Run on a laptop

No build step or dependency installation is required. Open a terminal in the
repository folder and start a local web server:

```powershell
cd "C:\path\to\interactive-sanskrit-alphabet-tutor"
python -m http.server 8000
```

Then open:

```text
http://localhost:8000/lab1/
```

Use `Ctrl+F5` to refresh cached files while developing.

## Open on laptop, mobile, or Android TV

The live version is available through GitHub Pages:

```text
https://budhisagar.github.io/interactive-sanskrit-alphabet-tutor/lab1/
```

- **Laptop/desktop:** Open the link in Chrome, Edge, Firefox, or another modern
  browser.
- **Mobile phone/tablet:** Open the link in the mobile browser. In Android
  Chrome, choose **⋮ → Add to Home screen** for app-like access.
- **Android TV:** Open the same link in TV Bro, Chrome, or another Android TV
  browser. Use the TV remote, an air mouse, or a connected keyboard.

Internet access is required for the GitHub Pages version. Recorded audio uploaded
by a user is stored only in that browser. To share recordings with every visitor,
download them and add them under `lab1/audio/` using the documented workflow.

## Features

- Play a learning set automatically, three times per character, then continue.
- Click or tap the large animated character to replay it and hear it aloud again.
- Choose an installed TTS voice or use a recorded pronunciation/MP3.
- Recorded audio remains selected when playback fails; an explicit error is shown
  so the recording can be replaced without changing the pronunciation source.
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
