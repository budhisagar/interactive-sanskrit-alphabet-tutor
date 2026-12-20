# Interactive Sanskrit Alphabet Tutor

## [🚀 Launch the Live Writing Tutor](https://budhisagar.github.io/interactive-sanskrit-alphabet-tutor/lab1/)

> A free, distraction-free way to watch characters and numbers being written,
> hear accurate pronunciation, and practise at your own pace.

## For learners and families

### What can you do?

- Learn Sanskrit characters with animated handwriting and pronunciation.
- Practise English alphabets, English numbers, and Hindi numbers.
- Paste a character or word from another language to animate and read it.
- Click or tap the large animated character to replay it and hear it again.
- Play a learning set three times per character, then continue automatically.
- Use browser text-to-speech or your own recorded pronunciation.

### Learn with a familiar voice

Parents, guardians, teachers, and learners can record pronunciation directly
while practising—no separate audio tool is required.

Children can then learn with the familiar voice of someone they love and trust.
Hearing a parent or guardian can create a greater sense of comfort, closeness,
confidence, and emotional connection while learning a new language.

Recordings remain in the same browser where they were created. They are not
automatically uploaded or shared, and remain available until the recording is
removed or that site's browser data is cleared.

### Use it on your device

Open the live tutor on:

- **Laptop or desktop:** [Launch the tutor](https://budhisagar.github.io/interactive-sanskrit-alphabet-tutor/lab1/)
  in Chrome, Edge, Firefox, or another modern browser.
- **Phone or tablet:** Open the same link in the mobile browser. Android Chrome
  users can choose **⋮ → Add to Home screen** for app-like access.
- **Android TV:** Open the same link in TV Bro, Chrome, or another Android TV
  browser. Use the TV remote, an air mouse, or a connected keyboard.

Internet access is required for the live version.

---

## For contributors and developers

### Project purpose

Finding high-quality alphabet lessons with accurate pronunciation—especially
for Sanskrit—is still difficult. Correct pronunciation is important because
small changes in a sound can change the learning outcome.

This open-source project aims to build, with help from the developer community,
a free, distraction-free, multilingual alphabet and pronunciation resource. Its
initial focus is Sanskrit, while its reusable design supports other languages,
characters, words, and number systems.

### Why contribute?

Community contributions can improve pronunciation quality without making the
experience noisy or complicated. Contributors can add:

- Accurate, clear recordings for each character or word
- New language and number packs
- Better handwriting animation, accessibility, and pronunciation guidance
- Compatible pronunciation assets in a permitted, open format

### Run locally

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

### Technical features

- Play a learning set automatically, three times per character, then continue.
- Click, tap, Enter, or Space replays the large animated character and reads it.
- Use an installed text-to-speech voice or recorded pronunciation audio.
- Recorded audio remains selected when playback fails; an explicit error is
  shown so the recording can be replaced without changing the source.
- Browser-local recordings are stored in IndexedDB and can be downloaded.
- Committed pronunciation files are loaded from `lab1/audio/`.

### Reusable architecture

- Language packs provide text, pronunciation, audio, and display sections.
- `lab1/writing-animator.js` contains the reusable object-oriented
  `WritingAnimator` used by every pack and custom text.
- Shared animation settings live in `AlphabetData.writingAnimation`; new
  languages do not need another animation implementation.

### Publish new recordings

1. Record or upload pronunciation in the tutor.
2. Download the recording for GitHub.
3. Place the file under `lab1/audio/<language>/`.
4. Map it in the matching file under `lab1/language-data/`.

See [lab1/audio/README.md](lab1/audio/README.md) for the complete workflow.

Only commit audio that you own or have permission to publish.
