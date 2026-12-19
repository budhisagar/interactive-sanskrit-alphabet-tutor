(function initialiseAlphabetApp(global) {
    "use strict";

    const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

    class LanguageHelper {
        constructor(data) {
            this.scriptDefaults = data.scriptDefaults;
            this.options = new Map(data.languageOptions.map((option) => [option.code, option.label]));
            this.alphabets = data.alphabets;
        }

        profileFor(text, fallbackLanguage) {
            for (const character of text) {
                const codePoint = character.codePointAt(0);
                const match = this.scriptDefaults.find((profile) =>
                    profile.ranges.some(([start, end]) => codePoint >= start && codePoint <= end)
                );

                if (match) {
                    return match;
                }
            }

            return {
                language: fallbackLanguage || this.browserLanguage(),
                direction: "ltr"
            };
        }

        resolveLanguage(language, text, fallbackLanguage) {
            if (language !== "auto") {
                return language;
            }

            return this.profileFor(text, fallbackLanguage).language;
        }

        directionFor(language, text, fallbackLanguage) {
            if (language === "auto") {
                return this.profileFor(text, fallbackLanguage).direction;
            }

            const scriptProfile = this.scriptDefaults.find((profile) => profile.language === language);
            return scriptProfile
                ? scriptProfile.direction
                : this.profileFor(text, fallbackLanguage).direction;
        }

        labelFor(language) {
            return this.options.get(language) || language;
        }

        browserLanguage() {
            return global.navigator.language || "en-US";
        }

        speechProfileFor(language) {
            const alphabet = this.alphabets.find((candidate) => candidate.language === language);
            return alphabet?.speech || {
                fallbacks: [language],
                rate: 0.78,
                minimumDurationMs: 1100
            };
        }

        graphemeCount(text) {
            if ("Segmenter" in global.Intl) {
                return [...new global.Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)].length;
            }
            return Array.from(text).length;
        }
    }

    class WritingAnimator {
        constructor(svg, languageHelper, onComplete) {
            this.svg = svg;
            this.languageHelper = languageHelper;
            this.onComplete = onComplete;
            this.frameId = null;
            this.currentText = "";
            this.currentLanguage = "auto";
            this.fallbackLanguage = "en-US";
        }

        createSvgElement(name, attributes = {}) {
            const element = global.document.createElementNS(SVG_NAMESPACE, name);
            for (const [attribute, value] of Object.entries(attributes)) {
                element.setAttribute(attribute, String(value));
            }
            return element;
        }

        render(text, language, fallbackLanguage) {
            this.currentText = text;
            this.currentLanguage = language;
            this.fallbackLanguage = fallbackLanguage;
            this.cancel();

            const title = this.createSvgElement("title");
            title.textContent = `Writing animation for ${text}`;
            const description = this.createSvgElement("desc");
            description.textContent = `${text} is revealed by a moving pen in solid ink.`;

            const definitions = this.createSvgElement("defs");
            const direction = this.languageHelper.directionFor(language, text, fallbackLanguage);
            const brushGradient = this.createSvgElement("linearGradient", {
                id: "writing-brush-gradient",
                x1: direction === "rtl" ? "100%" : "0%",
                y1: "0%",
                x2: direction === "rtl" ? "0%" : "100%",
                y2: "0%"
            });
            brushGradient.append(
                this.createSvgElement("stop", {
                    offset: "0%",
                    "stop-color": "#fff",
                    "stop-opacity": "1"
                }),
                this.createSvgElement("stop", {
                    offset: "88%",
                    "stop-color": "#fff",
                    "stop-opacity": "1"
                }),
                this.createSvgElement("stop", {
                    offset: "98%",
                    "stop-color": "#fff",
                    "stop-opacity": "0.42"
                }),
                this.createSvgElement("stop", {
                    offset: "100%",
                    "stop-color": "#fff",
                    "stop-opacity": "0"
                })
            );

            const roughEdgeFilter = this.createSvgElement("filter", {
                id: "writing-rough-edge",
                x: "-5%",
                y: "-10%",
                width: "110%",
                height: "120%"
            });
            const edgeNoise = this.createSvgElement("feTurbulence", {
                type: "fractalNoise",
                baseFrequency: "0.018 0.11",
                numOctaves: "2",
                seed: "17",
                result: "edgeNoise"
            });
            const edgeDisplacement = this.createSvgElement("feDisplacementMap", {
                in: "SourceGraphic",
                in2: "edgeNoise",
                scale: "7",
                xChannelSelector: "R",
                yChannelSelector: "G"
            });
            roughEdgeFilter.append(edgeNoise, edgeDisplacement);

            const inkTextureFilter = this.createSvgElement("filter", {
                id: "writing-ink-texture",
                x: "-3%",
                y: "-3%",
                width: "106%",
                height: "106%"
            });
            inkTextureFilter.append(
                this.createSvgElement("feTurbulence", {
                    type: "fractalNoise",
                    baseFrequency: "0.025 0.08",
                    numOctaves: "1",
                    seed: "9",
                    result: "inkNoise"
                }),
                this.createSvgElement("feDisplacementMap", {
                    in: "SourceGraphic",
                    in2: "inkNoise",
                    scale: "1.2",
                    xChannelSelector: "R",
                    yChannelSelector: "B"
                })
            );

            const inkMask = this.createSvgElement("mask", {
                id: "writing-ink-mask",
                maskUnits: "userSpaceOnUse",
                x: "0",
                y: "0",
                width: "1000",
                height: "400"
            });
            const maskBackground = this.createSvgElement("rect", {
                x: "0",
                y: "0",
                width: "1000",
                height: "400",
                fill: "#000"
            });
            const reveal = this.createSvgElement("rect", {
                x: "0",
                y: "0",
                width: "0",
                height: "400",
                fill: "url(#writing-brush-gradient)",
                filter: "url(#writing-rough-edge)"
            });
            inkMask.append(maskBackground, reveal);
            definitions.append(
                brushGradient,
                roughEdgeFilter,
                inkTextureFilter,
                inkMask
            );

            const textAttributes = {
                x: 500,
                y: 220,
                "text-anchor": "middle",
                "dominant-baseline": "middle",
                direction
            };
            const guide = this.createSvgElement("text", {
                ...textAttributes,
                class: "writing-guide"
            });
            const ink = this.createSvgElement("text", {
                ...textAttributes,
                class: "writing-ink",
                mask: "url(#writing-ink-mask)"
            });

            for (const element of [guide, ink]) {
                element.textContent = text;
                element.setAttributeNS(
                    "http://www.w3.org/XML/1998/namespace",
                    "space",
                    "preserve"
                );
            }

            const nib = this.createSvgElement("g", {
                class: "writing-nib",
                "aria-hidden": "true",
                opacity: "0"
            });
            nib.append(
                this.createSvgElement("ellipse", {
                    class: "writing-nib-shadow",
                    cx: "8",
                    cy: "8",
                    rx: "17",
                    ry: "5"
                }),
                this.createSvgElement("path", {
                    class: "writing-nib-handle",
                    d: "M 4 -4 L 31 -49 Q 34 -55 40 -51 L 17 1 Z"
                }),
                this.createSvgElement("path", {
                    class: "writing-nib-ferrule",
                    d: "M 1 1 L 8 -17 L 18 -11 Z"
                }),
                this.createSvgElement("path", {
                    class: "writing-nib-point",
                    d: "M 0 0 L 8 -17 L 13 -10 Z"
                }),
                this.createSvgElement("circle", {
                    class: "writing-nib-ink",
                    cx: "0",
                    cy: "0",
                    r: "3.8"
                }),
                this.createSvgElement("path", {
                    class: "writing-nib-highlight",
                    d: "M 9 -8 L 31 -47"
                })
            );

            this.svg.replaceChildren(title, description, definitions, guide, ink, nib);

            this.fitText(guide, ink);
            const bounds = ink.getBBox();
            const padding = Math.max(18, Math.min(34, bounds.width * 0.08));
            const startX = Math.max(4, bounds.x - padding);
            const endX = Math.min(996, bounds.x + bounds.width + padding);

            reveal.setAttribute("x", direction === "rtl" ? endX.toFixed(2) : startX.toFixed(2));
            this.animate(reveal, nib, bounds, startX, endX, direction);
        }

        fitText(...elements) {
            const startingSize = this.graphemeCount(this.currentText) === 1 ? 280 : 250;
            for (const element of elements) {
                element.style.fontSize = `${startingSize}px`;
            }

            const measuredWidth = elements[0].getComputedTextLength();
            const fittedSize = measuredWidth > 820
                ? Math.max(18, startingSize * (820 / measuredWidth))
                : startingSize;

            for (const element of elements) {
                element.style.fontSize = `${fittedSize}px`;
            }
        }

        animate(reveal, nib, bounds, startX, endX, direction) {
            const reducedMotion = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
            const duration = reducedMotion
                ? 0
                : Math.min(
                    4400,
                    Math.max(1600, 940 + (this.graphemeCount(this.currentText) * 285))
                );
            const startTime = global.performance.now();
            const travelWidth = Math.max(1, endX - startX);
            const strokePasses = Math.max(2, this.graphemeCount(this.currentText) * 2);

            const drawFrame = (now) => {
                const elapsed = duration === 0 ? 1 : Math.min(1, (now - startTime) / duration);
                const eased = elapsed < 0.5
                    ? 2 * elapsed * elapsed
                    : 1 - Math.pow(-2 * elapsed + 2, 2) / 2;
                const visibleWidth = travelWidth * eased;
                const revealX = direction === "rtl"
                    ? endX - visibleWidth
                    : startX;
                const leadingX = direction === "rtl"
                    ? revealX
                    : revealX + visibleWidth;
                const cycle = (elapsed * strokePasses * Math.PI * 2) + (Math.PI / 5);
                const verticalPosition = 0.56 + (Math.sin(cycle) * 0.22);
                const penY = bounds.y + (bounds.height * verticalPosition);
                const penTilt = (Math.cos(cycle) * 7) - 4;
                const horizontalMirror = direction === "rtl" ? -1 : 1;
                const penOpacity = reducedMotion
                    ? 0
                    : Math.min(1, elapsed * 12, (1 - elapsed) * 15);

                reveal.setAttribute("x", revealX.toFixed(2));
                reveal.setAttribute("width", visibleWidth.toFixed(2));
                nib.setAttribute(
                    "transform",
                    `translate(${leadingX.toFixed(2)} ${penY.toFixed(2)}) scale(${horizontalMirror} 1) rotate(${penTilt.toFixed(2)})`
                );
                nib.setAttribute("opacity", penOpacity.toFixed(3));

                if (elapsed < 1) {
                    this.frameId = global.requestAnimationFrame(drawFrame);
                    return;
                }

                this.frameId = null;
                nib.setAttribute("opacity", "0");
                this.onComplete(this.currentText);
            };

            this.frameId = global.requestAnimationFrame(drawFrame);
        }

        replay() {
            this.render(this.currentText, this.currentLanguage, this.fallbackLanguage);
        }

        cancel() {
            if (this.frameId !== null) {
                global.cancelAnimationFrame(this.frameId);
                this.frameId = null;
            }
        }

        graphemeCount(text) {
            if ("Segmenter" in global.Intl) {
                return [...new global.Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)].length;
            }
            return Array.from(text).length;
        }
    }

    class PronunciationAudioLibrary {
        constructor() {
            this.databaseName = "alphabet-pronunciation-audio";
            this.storeName = "recordings";
            this.databasePromise = null;
        }

        isSupported() {
            return "indexedDB" in global;
        }

        openDatabase() {
            if (!this.isSupported()) {
                return Promise.reject(
                    new Error("This browser cannot store uploaded or recorded pronunciation files.")
                );
            }
            if (this.databasePromise) {
                return this.databasePromise;
            }

            this.databasePromise = new Promise((resolve, reject) => {
                const request = global.indexedDB.open(this.databaseName, 1);
                request.onupgradeneeded = () => {
                    const database = request.result;
                    if (!database.objectStoreNames.contains(this.storeName)) {
                        database.createObjectStore(this.storeName);
                    }
                };
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(
                    request.error || new Error("The pronunciation library could not be opened.")
                );
                request.onblocked = () => reject(
                    new Error("Close another copy of this page, then try recording again.")
                );
            });

            return this.databasePromise;
        }

        async load(key) {
            if (!key) {
                return null;
            }
            const database = await this.openDatabase();
            return new Promise((resolve, reject) => {
                const request = database
                    .transaction(this.storeName, "readonly")
                    .objectStore(this.storeName)
                    .get(key);
                request.onsuccess = () => resolve(request.result || null);
                request.onerror = () => reject(
                    request.error || new Error("The local pronunciation file could not be read.")
                );
            });
        }

        async save(key, blob, fileName) {
            if (!key || !blob) {
                throw new Error("A character and an audio file are required.");
            }
            const database = await this.openDatabase();
            const entry = {
                blob,
                fileName,
                createdAt: Date.now()
            };

            await new Promise((resolve, reject) => {
                const transaction = database.transaction(this.storeName, "readwrite");
                transaction.objectStore(this.storeName).put(entry, key);
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(
                    transaction.error || new Error("The pronunciation file could not be saved.")
                );
                transaction.onabort = () => reject(
                    transaction.error || new Error("Saving the pronunciation file was cancelled.")
                );
            });
            return entry;
        }

        async remove(key) {
            if (!key) {
                return;
            }
            const database = await this.openDatabase();
            await new Promise((resolve, reject) => {
                const transaction = database.transaction(this.storeName, "readwrite");
                transaction.objectStore(this.storeName).delete(key);
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(
                    transaction.error || new Error("The local pronunciation file could not be removed.")
                );
                transaction.onabort = () => reject(
                    transaction.error || new Error("Removing the pronunciation file was cancelled.")
                );
            });
        }
    }

    class PronunciationAudioPlayer {
        constructor(library, showStatus) {
            this.library = library;
            this.showStatus = showStatus;
            this.audio = new global.Audio();
            this.preparedLesson = null;
            this.source = null;
            this.objectUrl = null;
            this.hasCustomAudio = false;
            this.prepareVersion = 0;
            this.playbackResolver = null;

            this.audio.addEventListener("ended", () => {
                this.showStatus("Recorded pronunciation finished. You can replay or continue.");
                this.resolvePlayback(true);
            });
            this.audio.addEventListener("error", () => {
                if (this.source) {
                    this.showStatus(
                        "The pronunciation file could not be played. Check its format or upload another file.",
                        true
                    );
                    this.resolvePlayback(false);
                }
            });
        }

        async prepare(lesson) {
            this.cancel();
            const prepareVersion = this.prepareVersion;

            const stored = lesson.audioKey && this.library.isSupported()
                ? await this.library.load(lesson.audioKey)
                : null;
            if (prepareVersion !== this.prepareVersion) {
                return { available: false, hasCustomAudio: false, stale: true };
            }
            this.preparedLesson = lesson;
            if (stored?.blob) {
                this.objectUrl = global.URL.createObjectURL(stored.blob);
                this.source = this.objectUrl;
                this.hasCustomAudio = true;
            } else if (lesson.audioUrl) {
                this.source = lesson.audioUrl;
                this.hasCustomAudio = false;
            }

            if (this.source) {
                this.audio.src = this.source;
                this.audio.preload = "metadata";
                this.audio.load();
            }

            return {
                available: Boolean(this.source),
                hasCustomAudio: this.hasCustomAudio,
                fileName: stored?.fileName || null,
                blob: stored?.blob || null,
                sourceLabel: this.hasCustomAudio
                    ? "Local recording / MP3"
                    : lesson.audioUrl
                        ? "Language-pack audio"
                        : null
            };
        }

        async play() {
            if (!this.source) {
                this.showStatus(
                    "No audio is available for this character. Record or upload a pronunciation file first.",
                    true
                );
                return false;
            }

            this.showStatus("Playing the recorded pronunciation.");
            this.stopPlayback();
            return new Promise((resolve) => {
                this.playbackResolver = resolve;
                const playback = this.audio.play();
                if (playback && typeof playback.catch === "function") {
                    playback.catch((error) => {
                        this.showStatus(
                            `The pronunciation could not be played: ${error.message || "browser playback failed"}.`,
                            true
                        );
                        this.resolvePlayback(false);
                    });
                }
            });
        }

        stopPlayback() {
            this.audio.pause();
            if (this.audio.readyState > 0) {
                this.audio.currentTime = 0;
            }
            this.resolvePlayback(false);
        }

        resolvePlayback(completed) {
            if (!this.playbackResolver) {
                return;
            }
            const resolve = this.playbackResolver;
            this.playbackResolver = null;
            resolve(completed);
        }

        cancel() {
            this.prepareVersion += 1;
            this.stopPlayback();
            this.source = null;
            this.audio.removeAttribute("src");
            this.audio.load();
            this.preparedLesson = null;
            this.hasCustomAudio = false;
            if (this.objectUrl) {
                global.URL.revokeObjectURL(this.objectUrl);
                this.objectUrl = null;
            }
        }
    }

    class PronunciationRecorder {
        constructor(showStatus) {
            this.showStatus = showStatus;
            this.mediaRecorder = null;
            this.stream = null;
            this.chunks = [];
            this.completion = null;
            this.stopTimer = null;
            this.discardRecording = false;
            this.requestVersion = 0;
            this.supported =
                "mediaDevices" in global.navigator &&
                "getUserMedia" in global.navigator.mediaDevices &&
                "MediaRecorder" in global;
        }

        get isRecording() {
            return this.mediaRecorder?.state === "recording";
        }

        async start(onComplete) {
            if (!this.supported) {
                throw new Error("Microphone recording is not supported by this browser.");
            }
            if (this.isRecording) {
                throw new Error("A pronunciation recording is already in progress.");
            }

            this.discardRecording = false;
            this.completion = onComplete;
            const requestVersion = ++this.requestVersion;
            this.stream = await global.navigator.mediaDevices.getUserMedia({ audio: true });
            if (requestVersion !== this.requestVersion || this.discardRecording) {
                this.stream.getTracks().forEach((track) => track.stop());
                this.stream = null;
                return false;
            }
            const preferredTypes = [
                "audio/webm;codecs=opus",
                "audio/ogg;codecs=opus",
                "audio/mp4"
            ];
            const mimeType = preferredTypes.find((type) =>
                global.MediaRecorder.isTypeSupported(type)
            );
            this.mediaRecorder = mimeType
                ? new global.MediaRecorder(this.stream, { mimeType })
                : new global.MediaRecorder(this.stream);
            this.chunks = [];

            const mediaRecorder = this.mediaRecorder;
            const chunks = this.chunks;
            mediaRecorder.addEventListener("dataavailable", (event) => {
                if (event.data.size > 0) {
                    chunks.push(event.data);
                }
            });
            mediaRecorder.addEventListener("stop", () => {
                const blob = new Blob(chunks, {
                    type: mediaRecorder.mimeType || "audio/webm"
                });
                const completion = this.completion;
                const discardRecording = this.discardRecording;
                this.cleanUp();
                if (!discardRecording && completion && blob.size > 0) {
                    Promise.resolve(completion(blob)).catch((error) => {
                        this.showStatus(
                            `The recording could not be saved: ${error.message || "storage failed"}.`,
                            true
                        );
                    });
                }
            });
            this.mediaRecorder.addEventListener("error", (event) => {
                this.showStatus(
                    `Microphone recording failed: ${event.error?.message || "unknown audio error"}.`,
                    true
                );
                this.cancel();
            });

            this.mediaRecorder.start(250);
            this.stopTimer = global.setTimeout(() => this.stop(), 12000);
            return true;
        }

        stop() {
            if (this.stopTimer !== null) {
                global.clearTimeout(this.stopTimer);
                this.stopTimer = null;
            }
            if (this.isRecording) {
                this.mediaRecorder.stop();
            }
        }

        cancel() {
            this.requestVersion += 1;
            this.discardRecording = true;
            this.completion = null;
            if (this.stopTimer !== null) {
                global.clearTimeout(this.stopTimer);
                this.stopTimer = null;
            }
            if (this.isRecording) {
                this.mediaRecorder.stop();
                return;
            }
            this.cleanUp();
        }

        cleanUp() {
            if (this.stream) {
                this.stream.getTracks().forEach((track) => track.stop());
            }
            if (this.stopTimer !== null) {
                global.clearTimeout(this.stopTimer);
            }
            this.mediaRecorder = null;
            this.stream = null;
            this.stopTimer = null;
            this.chunks = [];
            this.completion = null;
        }
    }

    class SpeechReader {
        constructor(languageHelper, button, statusElement) {
            this.languageHelper = languageHelper;
            this.button = button;
            this.statusElement = statusElement;
            this.synthesis = global.speechSynthesis;
            this.currentUtterance = null;
            this.currentSession = null;
            this.repeatTimer = null;
            this.supported = "speechSynthesis" in global && "SpeechSynthesisUtterance" in global;
        }

        initialise() {
            if (!this.supported) {
                this.button.disabled = true;
                this.showStatus("Read aloud is not supported by this browser.", true);
            }
        }

        read({ text, language, fallbackLanguage, pronunciation, voiceIdentifier }) {
            if (!this.supported) {
                return Promise.resolve(false);
            }

            this.cancel();
            const speechLanguage = this.languageHelper.resolveLanguage(
                language,
                text,
                fallbackLanguage
            );
            const spokenText = pronunciation || text;
            const speechProfile = this.languageHelper.speechProfileFor(speechLanguage);
            const voice = voiceIdentifier
                ? this.voiceWithIdentifier(voiceIdentifier) || this.findVoice(speechLanguage, speechProfile)
                : this.findVoice(speechLanguage, speechProfile);
            const isShort = this.languageHelper.graphemeCount(text) <= 2;
            const minimumDurationMs = isShort
                ? Math.max(1000, speechProfile.minimumDurationMs || 1100)
                : 0;

            let resolveCompletion;
            const completion = new Promise((resolve) => {
                resolveCompletion = resolve;
            });
            this.currentSession = {
                displayedText: text,
                spokenText,
                speechLanguage: voice?.lang || speechLanguage,
                voice,
                rate: speechProfile.rate || (isShort ? 0.62 : 0.82),
                minimumDurationMs,
                spokenDurationMs: 0,
                repetitions: 0,
                maximumRepetitions: Math.max(8, Math.ceil(minimumDurationMs / 120)),
                repeatPauseMs: speechProfile.repeatPauseMs || 120,
                completionResolved: false,
                resolveCompletion
            };
            this.showStatus(`Preparing the browser voice for ${this.languageHelper.labelFor(speechLanguage)}…`);
            this.speakCurrentSession();
            return completion;
        }

        speakCurrentSession() {
            const session = this.currentSession;
            if (!session) {
                return;
            }

            const utterance = new global.SpeechSynthesisUtterance(session.spokenText);
            let utteranceStartedAt = null;

            utterance.lang = session.speechLanguage;
            utterance.rate = session.rate;
            utterance.pitch = 1;
            if (session.voice) {
                utterance.voice = session.voice;
                utterance.lang = session.voice.lang;
            }

            utterance.onstart = () => {
                utteranceStartedAt = global.performance.now();
                this.button.classList.add("is-speaking");
                this.button.setAttribute("aria-pressed", "true");
                const voiceName = session.voice
                    ? ` (${session.voice.name})`
                    : "";
                const prefix = session.repetitions > 0 ? "Repeating clearly" : "Reading";
                this.showStatus(
                    `${prefix} with ${this.languageHelper.labelFor(utterance.lang)}${voiceName}.`
                );
            };
            utterance.onend = () => {
                if (utteranceStartedAt !== null) {
                    session.spokenDurationMs += global.performance.now() - utteranceStartedAt;
                }
                this.currentUtterance = null;

                const needsLongerPractice =
                    session.minimumDurationMs > 0 &&
                    session.spokenDurationMs < session.minimumDurationMs;
                if (needsLongerPractice && session.repetitions < session.maximumRepetitions) {
                    session.repetitions += 1;
                    this.repeatTimer = global.setTimeout(() => {
                        this.repeatTimer = null;
                        this.speakCurrentSession();
                    }, session.repeatPauseMs);
                    return;
                }

                this.finish();
            };
            utterance.onerror = (event) => {
                if (event.error === "canceled" || event.error === "interrupted") {
                    this.finish(false, false);
                    return;
                }
                this.showStatus(
                    "The browser could not read this text. Try another language or installed voice.",
                    true
                );
                this.finish(false, false);
            };

            this.currentUtterance = utterance;
            this.synthesis.speak(utterance);
        }

        findVoice(language, speechProfile) {
            return this.rankedVoices(language, speechProfile)[0]?.voice || null;
        }

        rankedVoices(language, speechProfile) {
            const voices = this.synthesis.getVoices();
            const requestedCodes = [...new Set([
                language,
                ...(speechProfile.fallbacks || [])
            ])].filter(Boolean);
            const preferredNames = speechProfile.preferredVoiceNames || [];
            const excludedNames = speechProfile.excludedVoiceNames || [];

            const candidates = voices.map((voice) => {
                const voiceLanguage = voice.lang.toLowerCase();
                let languageScore = -1;

                requestedCodes.forEach((code, index) => {
                    const normalizedCode = code.toLowerCase();
                    const baseLanguage = normalizedCode.split("-")[0];
                    if (voiceLanguage === normalizedCode) {
                        languageScore = Math.max(languageScore, 700 - (index * 70));
                    } else if (voiceLanguage.split("-")[0] === baseLanguage) {
                        languageScore = Math.max(languageScore, 500 - (index * 70));
                    }
                });

                const preferredIndex = preferredNames.findIndex((name) =>
                    voice.name.toLowerCase().includes(name.toLowerCase())
                );
                const isExcluded = excludedNames.some((name) =>
                    voice.name.toLowerCase().includes(name.toLowerCase())
                );
                const preferredScore = preferredIndex >= 0
                    ? 360 - (preferredIndex * 25)
                    : 0;
                const localScore = speechProfile.preferLocalVoice && voice.localService ? 80 : 0;

                return {
                    voice,
                    languageScore,
                    isExcluded,
                    score: languageScore + preferredScore + localScore
                };
            }).filter((candidate) => candidate.languageScore >= 0)
              .sort((left, right) => right.score - left.score);

            const allowedCandidates = candidates.filter((candidate) => !candidate.isExcluded);
            return allowedCandidates.length > 0 ? allowedCandidates : candidates;
        }

        voiceWithIdentifier(identifier) {
            return this.synthesis.getVoices().find(
                (voice) => this.voiceIdentifierFor(voice) === identifier
            ) || null;
        }

        voiceIdentifierFor(voice) {
            return voice.voiceURI || `${voice.lang}:${voice.name}`;
        }

        cancel() {
            if (this.currentUtterance) {
                this.currentUtterance.onstart = null;
                this.currentUtterance.onend = null;
                this.currentUtterance.onerror = null;
            }
            if (this.supported) {
                this.synthesis.cancel();
            }
            if (this.repeatTimer !== null) {
                global.clearTimeout(this.repeatTimer);
                this.repeatTimer = null;
            }
            this.resolveSession(this.currentSession, false);
            this.currentUtterance = null;
            this.currentSession = null;
            this.button.classList.remove("is-speaking");
            this.button.setAttribute("aria-pressed", "false");
        }

        finish(clearMessage = true, completed = true) {
            const finishedSession = this.currentSession;
            const voiceName = finishedSession?.voice?.name;
            const selectedLanguage = finishedSession?.speechLanguage;
            this.resolveSession(finishedSession, completed);
            this.currentUtterance = null;
            this.currentSession = null;
            this.button.classList.remove("is-speaking");
            this.button.setAttribute("aria-pressed", "false");
            if (clearMessage) {
                const voiceDescription = voiceName ? ` with ${voiceName}` : "";
                const languageDescription = selectedLanguage
                    ? ` (${this.languageHelper.labelFor(selectedLanguage)})`
                    : "";
                this.showStatus(
                    `Reading complete${voiceDescription}${languageDescription}. You can replay or continue.`
                );
            }
        }

        resolveSession(session, completed) {
            if (!session || session.completionResolved) {
                return;
            }
            session.completionResolved = true;
            session.resolveCompletion(completed);
        }

        showStatus(message, isError = false) {
            this.statusElement.textContent = message;
            this.statusElement.classList.toggle("is-error", isError);
        }

        clearStatus() {
            if (!this.supported) {
                this.showStatus("Read aloud is not supported by this browser.", true);
                return;
            }
            this.showStatus("");
        }
    }

    class AlphabetRenderer {
        constructor(container) {
            this.container = container;
        }

        render(alphabet, onSelect) {
            this.container.replaceChildren();
            let tileIndex = 0;

            for (const sectionData of alphabet.sections) {
                const section = global.document.createElement("section");
                section.className = "alphabet-section";
                section.setAttribute("aria-labelledby", `${sectionData.id}-title`);

                const heading = global.document.createElement("div");
                heading.className = "section-heading";
                const title = global.document.createElement("h2");
                title.id = `${sectionData.id}-title`;
                title.textContent = sectionData.title;
                heading.append(title);
                section.append(heading);

                if (sectionData.layout === "rows") {
                    const rows = global.document.createElement("div");
                    rows.className = "alphabet-rows";
                    for (const values of sectionData.rows) {
                        const row = global.document.createElement("div");
                        row.className = "alphabet-row";
                        for (const value of values) {
                            row.append(this.createTile(value, sectionData, alphabet, tileIndex++, onSelect));
                        }
                        rows.append(row);
                    }
                    section.append(rows);
                } else {
                    const grid = global.document.createElement("div");
                    grid.className = "alphabet-grid";
                    for (const value of sectionData.items) {
                        grid.append(this.createTile(value, sectionData, alphabet, tileIndex++, onSelect));
                    }
                    section.append(grid);
                }

                this.container.append(section);
            }
        }

        createTile(value, section, alphabet, index, onSelect) {
            const button = global.document.createElement("button");
            button.type = "button";
            button.className = "alphabet-tile";
            if (section.tileStyle) {
                button.classList.add(`alphabet-tile--${section.tileStyle}`);
            }
            button.style.setProperty("--tile-index", String(index));
            button.textContent = value;
            button.lang = alphabet.htmlLanguage;
            button.setAttribute("aria-label", `Open writing lesson for ${value}`);
            button.addEventListener("click", () => onSelect(value, index));
            return button;
        }
    }

    class LessonDialog {
        constructor(languageHelper, languageOptions) {
            this.languageHelper = languageHelper;
            this.dialog = global.document.getElementById("writing-dialog");
            this.card = this.dialog.querySelector(".lesson-card");
            this.title = global.document.getElementById("lesson-title");
            this.hint = global.document.getElementById("writing-hint");
            this.languageSelect = global.document.getElementById("lesson-language");
            this.voiceSelect = global.document.getElementById("lesson-voice");
            this.sourceSelect = global.document.getElementById("pronunciation-source");
            this.closeButton = global.document.getElementById("close-dialog");
            this.replayButton = global.document.getElementById("replay-writing");
            this.speakButton = global.document.getElementById("speak-text");
            this.speakIcon = global.document.getElementById("speak-action-icon");
            this.speakLabel = global.document.getElementById("speak-action-label");
            this.sequenceButton = global.document.getElementById("play-sequence");
            this.sequenceIcon = this.sequenceButton.querySelector(".sequence-button__icon");
            this.sequenceLabel = this.sequenceButton.querySelector(".sequence-button__label");
            this.nextButton = global.document.getElementById("next-character");
            this.nextLabel = this.nextButton.querySelector(".next-button__label");
            this.previousButton = global.document.getElementById("previous-character");
            this.previousLabel = this.previousButton.querySelector(".previous-button__label");
            this.recordButton = global.document.getElementById("record-pronunciation");
            this.recordLabel = global.document.getElementById("record-pronunciation-label");
            this.uploadInput = global.document.getElementById("upload-pronunciation");
            this.downloadButton = global.document.getElementById("download-pronunciation");
            this.removeButton = global.document.getElementById("remove-pronunciation");
            this.audioAvailability = global.document.getElementById("audio-availability");
            this.status = global.document.getElementById("speech-status");
            this.currentLesson = null;
            this.audioState = null;
            this.sequenceActive = false;
            this.sequenceToken = 0;
            this.sequencePass = 1;
            this.sequenceBusy = false;
            this.sequenceTimer = null;

            this.populateLanguageSelect(this.languageSelect, languageOptions);
            this.audioLibrary = new PronunciationAudioLibrary();
            this.audioPlayer = new PronunciationAudioPlayer(
                this.audioLibrary,
                (message, isError) => this.showStatus(message, isError)
            );
            this.audioRecorder = new PronunciationRecorder(
                (message, isError) => this.showStatus(message, isError)
            );
            this.speechReader = new SpeechReader(
                languageHelper,
                this.speakButton,
                this.status
            );
            this.animator = new WritingAnimator(
                global.document.getElementById("writing-canvas"),
                languageHelper,
                () => this.handleAnimationComplete()
            );

            this.bindEvents();
            this.speechReader.initialise();
            this.recordButton.disabled = !(
                this.audioRecorder.supported && this.audioLibrary.isSupported()
            );
            this.uploadInput.disabled = !this.audioLibrary.isSupported();
        }

        populateLanguageSelect(select, options) {
            const fragment = global.document.createDocumentFragment();
            for (const optionData of options) {
                const option = global.document.createElement("option");
                option.value = optionData.code;
                option.textContent = optionData.label;
                fragment.append(option);
            }
            select.replaceChildren(fragment);
        }

        bindEvents() {
            this.closeButton.addEventListener("click", () => this.close());
            this.replayButton.addEventListener("click", () => {
                this.stopSequence();
                this.replay();
            });
            this.speakButton.addEventListener("click", () => {
                this.stopSequence();
                this.readAloud();
            });
            this.sequenceButton.addEventListener("click", () => this.toggleSequence());
            this.sourceSelect.addEventListener("change", () => {
                this.stopSequence();
                this.speechReader.cancel();
                this.audioPlayer.cancel();
                this.updateReadControls();
                this.refreshAudioState();
            });
            this.recordButton.addEventListener("click", () => this.toggleRecording());
            this.uploadInput.addEventListener("change", () => this.uploadPronunciation());
            this.downloadButton.addEventListener("click", () => this.downloadPronunciation());
            this.removeButton.addEventListener("click", () => this.removePronunciation());
            this.nextButton.addEventListener("click", () => {
                this.stopSequence();
                if (this.currentLesson?.onNext) {
                    this.currentLesson.onNext();
                }
            });
            this.previousButton.addEventListener("click", () => {
                this.stopSequence();
                if (this.currentLesson?.onPrevious) {
                    this.currentLesson.onPrevious();
                }
            });
            this.languageSelect.addEventListener("change", () => {
                this.stopSequence();
                this.speechReader.cancel();
                this.refreshVoiceOptions();
                this.replay();
            });
            this.voiceSelect.addEventListener("change", () => {
                this.speechReader.cancel();
                this.speechReader.clearStatus();
            });
            if (this.speechReader.supported) {
                this.speechReader.synthesis.addEventListener(
                    "voiceschanged",
                    () => this.refreshVoiceOptions()
                );
            }
            this.dialog.addEventListener("close", () => {
                this.stopSequence("", true);
                this.animator.cancel();
                this.speechReader.cancel();
                this.audioPlayer.cancel();
                this.audioRecorder.cancel();
                this.resetRecordingControl();
            });
            this.dialog.addEventListener("click", (event) => {
                if (event.target !== this.dialog) {
                    return;
                }

                const bounds = this.card.getBoundingClientRect();
                const outsideCard =
                    event.clientX < bounds.left ||
                    event.clientX > bounds.right ||
                    event.clientY < bounds.top ||
                    event.clientY > bounds.bottom;
                if (outsideCard) {
                    this.close();
                }
            });
        }

        open(lesson) {
            const continuesSequence = Boolean(lesson.continueSequence && this.sequenceActive);
            if (!continuesSequence) {
                this.stopSequence();
            } else {
                this.sequencePass = 1;
                this.sequenceBusy = false;
                this.updateSequenceButton();
            }
            this.audioRecorder.cancel();
            this.audioPlayer.cancel();
            this.currentLesson = lesson;
            this.title.textContent = lesson.text;
            this.languageSelect.value = lesson.language;
            this.sourceSelect.value = lesson.audioUrl ? "audio" : "tts";
            this.speechReader.cancel();
            this.speechReader.clearStatus();
            this.audioState = null;
            this.downloadButton.hidden = true;
            this.removeButton.hidden = true;
            this.updateReadControls();
            this.refreshVoiceOptions();
            this.resetRecordingControl();
            this.audioAvailability.textContent = "Checking for recorded audio…";
            const audioReady = this.refreshAudioState({ preferRecordedAudio: true });
            this.hint.textContent = "Watch the stroke appear";
            this.updateNavigationButtons(false);

            if (!this.dialog.open) {
                this.dialog.showModal();
            }

            global.requestAnimationFrame(async () => {
                await audioReady;
                if (this.currentLesson !== lesson || !this.dialog.open) {
                    return;
                }
                if (lesson.startSequence) {
                    this.startSequence();
                } else {
                    this.replay();
                }
            });
        }

        replay() {
            if (!this.currentLesson) {
                return;
            }

            this.speechReader.cancel();
            this.audioPlayer.stopPlayback();
            this.updateNavigationButtons(false);
            this.animator.render(
                this.currentLesson.text,
                this.languageSelect.value,
                this.currentLesson.fallbackLanguage
            );
            this.hint.textContent = "Watch the stroke appear";
        }

        async readAloud() {
            if (!this.currentLesson) {
                return false;
            }

            if (this.sourceSelect.value === "audio") {
                if (this.audioPlayer.preparedLesson !== this.currentLesson) {
                    await this.refreshAudioState();
                }
                return this.audioPlayer.play();
            }

            this.audioPlayer.cancel();
            return this.speechReader.read({
                text: this.currentLesson.text,
                language: this.languageSelect.value,
                fallbackLanguage: this.currentLesson.fallbackLanguage,
                pronunciation: this.currentLesson.pronunciation,
                voiceIdentifier: this.voiceSelect.value === "auto"
                    ? null
                    : this.voiceSelect.value
            });
        }

        handleAnimationComplete() {
            const position = this.currentLesson?.position;
            const repetition = this.sequenceActive
                ? ` · repetition ${this.sequencePass} of 3`
                : "";
            this.hint.textContent = position
                ? `Writing complete · ${position}${repetition}`
                : `Writing complete${repetition}`;
            this.updateNavigationButtons(true);
            if (this.sequenceActive) {
                void this.completeSequencePass();
            }
        }

        toggleSequence() {
            if (this.sequenceActive) {
                this.stopSequence("Automatic 3× practice stopped.", true);
                return;
            }
            this.startSequence();
        }

        startSequence() {
            if (!this.currentLesson) {
                return;
            }

            this.speechReader.cancel();
            this.audioPlayer.stopPlayback();
            this.sequenceActive = true;
            this.sequenceToken += 1;
            this.sequencePass = 1;
            this.sequenceBusy = false;
            if (this.sequenceTimer !== null) {
                global.clearTimeout(this.sequenceTimer);
                this.sequenceTimer = null;
            }
            this.updateSequenceButton();
            this.showStatus(`Playing ${this.currentLesson.text} — repetition 1 of 3.`);
            this.replay();
        }

        async completeSequencePass() {
            if (!this.sequenceActive || this.sequenceBusy) {
                return;
            }

            const token = this.sequenceToken;
            const completedLesson = this.currentLesson;
            this.sequenceBusy = true;
            this.showStatus(
                `Playing ${completedLesson.text} — repetition ${this.sequencePass} of 3.`
            );

            await this.readAloud();
            if (!this.sequenceActive || token !== this.sequenceToken) {
                return;
            }

            this.sequenceBusy = false;
            if (this.sequencePass < 3) {
                this.sequencePass += 1;
                this.updateSequenceButton();
                this.showStatus(
                    `Next replay for ${completedLesson.text} — repetition ${this.sequencePass} of 3.`
                );
                this.sequenceTimer = global.setTimeout(() => {
                    this.sequenceTimer = null;
                    if (this.sequenceActive && token === this.sequenceToken) {
                        this.replay();
                    }
                }, 250);
                return;
            }

            if (completedLesson.onNext && !completedLesson.isLast) {
                this.showStatus(`Finished ${completedLesson.text}. Moving to the next character…`);
                completedLesson.onNext({ continueSequence: true });
                return;
            }

            this.stopSequence("All selected characters were played three times.", false);
        }

        stopSequence(message = "", cancelPlayback = false) {
            const wasActive = this.sequenceActive;
            this.sequenceActive = false;
            this.sequenceToken += 1;
            this.sequenceBusy = false;
            if (this.sequenceTimer !== null) {
                global.clearTimeout(this.sequenceTimer);
                this.sequenceTimer = null;
            }
            if (cancelPlayback) {
                this.speechReader.cancel();
                this.audioPlayer.stopPlayback();
                this.animator.cancel();
            }
            this.updateSequenceButton();
            if (wasActive && message) {
                this.showStatus(message);
            }
        }

        updateSequenceButton() {
            this.sequenceButton.classList.toggle("is-active", this.sequenceActive);
            this.sequenceButton.setAttribute("aria-pressed", String(this.sequenceActive));
            this.sequenceIcon.textContent = this.sequenceActive ? "■" : "▶";
            this.sequenceLabel.textContent = this.sequenceActive
                ? `Stop · ${this.sequencePass}/3`
                : "Play 3× & continue";
        }

        refreshVoiceOptions() {
            if (!this.currentLesson || !this.speechReader.supported) {
                this.voiceSelect.value = "auto";
                this.voiceSelect.disabled = !this.speechReader.supported;
                return;
            }

            const previousVoice = this.voiceSelect.value;
            const speechLanguage = this.languageHelper.resolveLanguage(
                this.languageSelect.value,
                this.currentLesson.text,
                this.currentLesson.fallbackLanguage
            );
            const speechProfile = this.languageHelper.speechProfileFor(speechLanguage);
            const rankedVoices = this.speechReader.rankedVoices(
                speechLanguage,
                speechProfile
            );
            const fragment = global.document.createDocumentFragment();
            const automaticOption = global.document.createElement("option");
            automaticOption.value = "auto";
            automaticOption.textContent = "Best available voice";
            fragment.append(automaticOption);

            rankedVoices.forEach(({ voice }, index) => {
                const option = global.document.createElement("option");
                option.value = this.speechReader.voiceIdentifierFor(voice);
                const recommended = index === 0 ? "Recommended · " : "";
                option.textContent = `${recommended}${voice.name} (${voice.lang})`;
                fragment.append(option);
            });

            this.voiceSelect.replaceChildren(fragment);
            this.voiceSelect.disabled =
                this.sourceSelect.value === "audio" || rankedVoices.length === 0;
            const stillAvailable = [...this.voiceSelect.options].some(
                (option) => option.value === previousVoice
            );
            this.voiceSelect.value = stillAvailable ? previousVoice : "auto";
        }

        async refreshAudioState({ preferRecordedAudio = false } = {}) {
            if (!this.currentLesson) {
                return null;
            }

            const lesson = this.currentLesson;
            try {
                const state = await this.audioPlayer.prepare(lesson);
                if (state.stale || this.currentLesson !== lesson) {
                    return null;
                }

                this.audioState = state;
                if (preferRecordedAudio) {
                    this.sourceSelect.value = state.available ? "audio" : "tts";
                }
                if (state.hasCustomAudio) {
                    this.audioAvailability.textContent =
                        "A local recording or MP3 is saved for this character in this browser.";
                } else if (lesson.audioUrl) {
                    this.audioAvailability.textContent =
                        "A pronunciation audio file is provided by this language pack.";
                } else {
                    this.audioAvailability.textContent =
                        "No audio file yet. Record with the microphone or upload a licensed MP3.";
                }
                this.downloadButton.hidden = !state.hasCustomAudio;
                this.removeButton.hidden = !state.hasCustomAudio;
                this.updateReadControls();
                return state;
            } catch (error) {
                if (this.currentLesson !== lesson) {
                    return null;
                }
                this.audioState = { available: Boolean(lesson.audioUrl), hasCustomAudio: false };
                this.audioAvailability.textContent =
                    "Local audio storage is unavailable, but a language-pack file can still be used.";
                this.downloadButton.hidden = true;
                this.removeButton.hidden = true;
                this.updateReadControls();
                this.showStatus(error.message || "The local pronunciation file could not be loaded.", true);
                return this.audioState;
            }
        }

        updateReadControls() {
            const usesAudio = this.sourceSelect.value === "audio";
            const audioAvailable = Boolean(this.audioState?.available);
            this.voiceSelect.disabled = usesAudio || !this.speechReader.supported;
            this.speakButton.disabled = usesAudio
                ? !audioAvailable
                : !this.speechReader.supported;
            this.speakIcon.textContent = usesAudio ? "▶" : "♪";
            this.speakLabel.textContent = usesAudio ? "Play recording" : "Read aloud";
        }

        async toggleRecording() {
            if (this.audioRecorder.isRecording) {
                this.audioRecorder.stop();
                this.recordLabel.textContent = "Saving…";
                return;
            }
            if (!this.currentLesson) {
                return;
            }

            this.stopSequence();
            this.speechReader.cancel();
            this.audioPlayer.cancel();
            this.sourceSelect.value = "audio";
            this.updateReadControls();
            try {
                const started = await this.audioRecorder.start(
                    (blob) => this.saveRecordedPronunciation(blob)
                );
                if (!started) {
                    this.resetRecordingControl();
                    return;
                }
                this.recordButton.classList.add("is-recording");
                this.recordLabel.textContent = "Stop recording";
                this.showStatus("Recording the pronunciation. Speak once clearly; recording stops after 12 seconds.");
            } catch (error) {
                this.resetRecordingControl();
                this.showStatus(
                    `Microphone recording was not started: ${error.message || "permission was not granted"}.`,
                    true
                );
            }
        }

        async saveRecordedPronunciation(blob) {
            const lesson = this.currentLesson;
            if (!lesson?.audioKey) {
                throw new Error("This character does not have a storage key.");
            }

            const extension = blob.type.includes("ogg")
                ? "ogg"
                : blob.type.includes("mp4")
                    ? "m4a"
                    : "webm";
            await this.audioLibrary.save(
                lesson.audioKey,
                blob,
                `pronunciation-${lesson.text}.${extension}`
            );
            this.resetRecordingControl();
            this.sourceSelect.value = "audio";
            await this.refreshAudioState({ preferRecordedAudio: true });
            this.showStatus("Recording saved in this browser and ready to play.");
        }

        async uploadPronunciation() {
            const [file] = this.uploadInput.files;
            this.uploadInput.value = "";
            if (!file || !this.currentLesson?.audioKey) {
                return;
            }
            this.stopSequence();

            const extension = file.name.split(".").pop()?.toLowerCase();
            const acceptedExtensions = new Set(["mp3", "m4a", "wav", "ogg", "webm"]);
            if (!file.type.startsWith("audio/") && !acceptedExtensions.has(extension)) {
                this.showStatus("Choose an MP3 or another supported audio file.", true);
                return;
            }
            if (file.size > 20 * 1024 * 1024) {
                this.showStatus("The pronunciation file must be smaller than 20 MB.", true);
                return;
            }

            try {
                await this.audioLibrary.save(
                    this.currentLesson.audioKey,
                    file,
                    file.name
                );
                this.sourceSelect.value = "audio";
                await this.refreshAudioState({ preferRecordedAudio: true });
                this.showStatus(`${file.name} is saved for this character and ready to play.`);
            } catch (error) {
                this.showStatus(
                    `The audio file could not be saved: ${error.message || "storage failed"}.`,
                    true
                );
            }
        }

        async downloadPronunciation() {
            if (!this.currentLesson?.audioKey) {
                return;
            }

            try {
                const stored = await this.audioLibrary.load(this.currentLesson.audioKey);
                if (!stored?.blob) {
                    this.showStatus(
                        "There is no local recording to download. Language-pack audio files are already in the project.",
                        true
                    );
                    return;
                }

                const safeOriginalName = (stored.fileName || "")
                    .split(/[\\/]/)
                    .pop()
                    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
                    .trim();
                const extension = this.audioExtensionFor(stored.blob, safeOriginalName);
                const nameWithoutExtension = safeOriginalName.replace(/\.[^.]+$/, "");
                const downloadName = `${nameWithoutExtension || `pronunciation-${this.currentLesson.text}`}.${extension}`;
                const objectUrl = global.URL.createObjectURL(stored.blob);
                const anchor = global.document.createElement("a");
                anchor.href = objectUrl;
                anchor.download = downloadName;
                global.document.body.append(anchor);
                anchor.click();
                anchor.remove();
                global.setTimeout(() => global.URL.revokeObjectURL(objectUrl), 1000);

                const folderName = this.currentLesson.audioPackId || "custom";
                this.showStatus(
                    `Downloaded ${downloadName}. Move it to lab1/audio/${folderName}/ before committing to GitHub.`
                );
            } catch (error) {
                this.showStatus(
                    `The recording could not be downloaded: ${error.message || "browser download failed"}.`,
                    true
                );
            }
        }

        audioExtensionFor(blob, fileName) {
            const extension = fileName.split(".").pop()?.toLowerCase();
            if (extension && extension !== fileName.toLowerCase()) {
                return extension;
            }

            const mimeExtensions = {
                "audio/mpeg": "mp3",
                "audio/mp3": "mp3",
                "audio/mp4": "m4a",
                "audio/wav": "wav",
                "audio/x-wav": "wav",
                "audio/ogg": "ogg",
                "audio/webm": "webm"
            };
            return mimeExtensions[blob.type.toLowerCase().split(";")[0]] || "webm";
        }

        async removePronunciation() {
            if (!this.currentLesson?.audioKey) {
                return;
            }
            this.stopSequence();

            try {
                await this.audioLibrary.remove(this.currentLesson.audioKey);
                await this.refreshAudioState({ preferRecordedAudio: true });
                this.showStatus("The local pronunciation file was removed.");
            } catch (error) {
                this.showStatus(
                    `The local audio could not be removed: ${error.message || "storage failed"}.`,
                    true
                );
            }
        }

        resetRecordingControl() {
            this.recordButton.classList.remove("is-recording");
            this.recordLabel.textContent = "Record";
        }

        showStatus(message, isError = false) {
            this.status.textContent = message;
            this.status.classList.toggle("is-error", isError);
        }

        updateNavigationButtons(animationComplete) {
            const hasNext = Boolean(this.currentLesson?.onNext);
            this.nextButton.hidden = !hasNext;
            this.nextButton.disabled = !animationComplete;
            if (hasNext) {
                this.nextLabel.textContent = this.currentLesson.nextLabel || "Next character";
            }

            const hasPrevious = Boolean(this.currentLesson?.onPrevious);
            this.previousButton.hidden = !hasPrevious;
            this.previousButton.disabled = !animationComplete;
            if (hasPrevious) {
                this.previousLabel.textContent =
                    this.currentLesson.previousLabel || "Previous character";
            }
        }

        close() {
            this.dialog.close();
        }
    }

    class AlphabetApplication {
        constructor(data) {
            this.data = data;
            this.activeAlphabet = data.alphabets[0];
            this.languageHelper = new LanguageHelper(data);
            this.renderer = new AlphabetRenderer(
                global.document.getElementById("alphabet-sections")
            );
            this.lessonDialog = new LessonDialog(
                this.languageHelper,
                data.languageOptions
            );
            this.customForm = global.document.getElementById("custom-practice-form");
            this.customText = global.document.getElementById("custom-text");
            this.customLanguage = global.document.getElementById("custom-language");
            this.alphabetPicker = global.document.getElementById("alphabet-picker");
            this.alphabetSelect = global.document.getElementById("alphabet-select");
            this.playLearningSetButton = global.document.getElementById("play-learning-set");
            this.activeItems = [];
        }

        start() {
            this.populateAlphabetPicker();
            this.lessonDialog.populateLanguageSelect(
                this.customLanguage,
                this.data.languageOptions
            );
            this.customLanguage.value = "auto";
            this.renderAlphabet();
            this.bindEvents();
        }

        populateAlphabetPicker() {
            if (this.data.alphabets.length < 2) {
                return;
            }

            for (const alphabet of this.data.alphabets) {
                const option = global.document.createElement("option");
                option.value = alphabet.id;
                option.textContent = alphabet.title;
                this.alphabetSelect.append(option);
            }
            this.alphabetPicker.hidden = false;
        }

        renderAlphabet() {
            global.document.documentElement.lang = this.activeAlphabet.htmlLanguage;
            global.document.title = `${this.activeAlphabet.title} - Alphabet Practice`;
            global.document.getElementById("page-title").textContent = this.activeAlphabet.title;
            global.document.getElementById("page-subtitle").textContent =
                this.activeAlphabet.subtitle;
            this.activeItems = this.flattenItems(this.activeAlphabet);
            this.renderer.render(
                this.activeAlphabet,
                (text, index) => this.openAlphabetCharacter(index)
            );
        }

        bindEvents() {
            this.customText.addEventListener("input", () => this.customText.setCustomValidity(""));
            this.customForm.addEventListener("submit", (event) => {
                event.preventDefault();
                const text = this.customText.value.trim();
                if (!text) {
                    this.customText.setCustomValidity("Enter a character or word to practise.");
                    this.customText.reportValidity();
                    return;
                }

                this.lessonDialog.open({
                    text,
                    language: this.customLanguage.value,
                    fallbackLanguage: this.activeAlphabet.language,
                    pronunciation: null,
                    audioKey: `custom:${this.customLanguage.value}:${text}`,
                    audioPackId: "custom",
                    isLast: true
                });
            });

            this.playLearningSetButton.addEventListener("click", () => {
                this.openAlphabetCharacter(0, { startSequence: true });
            });

            this.alphabetSelect.addEventListener("change", () => {
                const selectedAlphabet = this.data.alphabets.find(
                    (alphabet) => alphabet.id === this.alphabetSelect.value
                );
                if (selectedAlphabet) {
                    this.activeAlphabet = selectedAlphabet;
                    this.renderAlphabet();
                }
            });
        }

        openAlphabetCharacter(index, options = {}) {
            if (this.activeItems.length === 0) {
                return;
            }

            const normalisedIndex = (
                index % this.activeItems.length + this.activeItems.length
            ) % this.activeItems.length;
            const nextIndex = (normalisedIndex + 1) % this.activeItems.length;
            const previousIndex = (
                normalisedIndex - 1 + this.activeItems.length
            ) % this.activeItems.length;
            const text = this.activeItems[normalisedIndex];
            this.lessonDialog.open({
                text,
                language: this.activeAlphabet.language,
                fallbackLanguage: this.activeAlphabet.language,
                pronunciation: this.activeAlphabet.pronunciations?.[text] || null,
                audioKey: `${this.activeAlphabet.id}:${text}`,
                audioUrl: this.activeAlphabet.audioFiles?.[text] || null,
                audioPackId: this.activeAlphabet.id,
                position: `${normalisedIndex + 1} of ${this.activeItems.length}`,
                startSequence: Boolean(options.startSequence),
                continueSequence: Boolean(options.continueSequence),
                isLast: nextIndex === 0,
                nextLabel: nextIndex === 0 ? "Start again" : "Next character",
                previousLabel: normalisedIndex === 0 ? "Last character" : "Previous character",
                onNext: (nextOptions = {}) => this.openAlphabetCharacter(nextIndex, nextOptions),
                onPrevious: (nextOptions = {}) => this.openAlphabetCharacter(previousIndex, nextOptions)
            });
        }

        flattenItems(alphabet) {
            return alphabet.sections.flatMap((section) =>
                section.layout === "rows"
                    ? section.rows.flatMap((row) => row)
                    : section.items
            );
        }
    }

    const data = global.AlphabetData;
    if (!data || !Array.isArray(data.alphabets) || data.alphabets.length === 0) {
        throw new Error("AlphabetData must contain at least one alphabet.");
    }

    const startApplication = () => new AlphabetApplication(data).start();
    if (global.document.readyState === "loading") {
        global.document.addEventListener("DOMContentLoaded", startApplication, { once: true });
    } else {
        startApplication();
    }
})(window);
