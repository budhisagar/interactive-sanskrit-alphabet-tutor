# Pronunciation audio files

Microphone recordings and uploaded files are initially stored in the browser's
IndexedDB database `alphabet-pronunciation-audio`, not in this folder.

## Add a local recording to GitHub

1. Open a character and record or upload its pronunciation.
2. Click **Download for GitHub**.
3. Move the downloaded file into a pack folder here, for example:
   `lab1/audio/sanskrit/a.webm` or `lab1/audio/sanskrit/a.mp3`.
4. Update the matching language pack:

```js
audioFiles: {
    "अ": "audio/sanskrit/a.webm"
}
```

Paths in `audioFiles` are relative to `lab1/index.html`.

5. Review and commit the files:

```powershell
git add lab1/audio lab1/language-data
git commit -m "Add recorded Sanskrit pronunciations"
git push
```

Only commit audio that you own or are allowed to publish. Microphone recordings
may be downloaded as WebM, OGG, or M4A because the browser chooses the supported
recording format. Uploaded MP3 files remain MP3.
