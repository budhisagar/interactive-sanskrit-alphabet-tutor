(function initialiseAlphabetData(global) {
    "use strict";

    const alphabets = [];

    /*
     * Add a new language in three steps:
     * 1. Create a file in language-data/ and call AlphabetData.registerAlphabet(...).
     * 2. Add the new script before app.js in index.html.
     * 3. Give the pack a unique id, language, sections, and optional pronunciations.
     * 4. Optional: add audioFiles as { "character": "audio/file.webm" } for licensed
     *    pronunciation files that you copy into the project's audio/ folder.
     *    Microphone recordings and uploads made in the page are NOT saved in audio/.
     *    They are stored in the browser's IndexedDB database named
     *    "alphabet-pronunciation-audio" in the "recordings" store.
     * app.js does not need to change for normal language or number packs.
     */
    function registerAlphabet(alphabet) {
        if (!alphabet || !alphabet.id || !alphabet.language || !Array.isArray(alphabet.sections)) {
            throw new Error("A language pack needs id, language, and sections properties.");
        }
        if (alphabets.some((registered) => registered.id === alphabet.id)) {
            throw new Error(`A language pack with id "${alphabet.id}" is already registered.`);
        }

        alphabets.push(alphabet);
    }

    const languageOptions = [
        { code: "auto", label: "Auto-detect from text" },
        { code: "sa-IN", label: "Sanskrit" },
        { code: "hi-IN", label: "Hindi" },
        { code: "en-US", label: "English" },
        { code: "mr-IN", label: "Marathi" },
        { code: "bn-IN", label: "Bengali" },
        { code: "gu-IN", label: "Gujarati" },
        { code: "pa-IN", label: "Punjabi" },
        { code: "ta-IN", label: "Tamil" },
        { code: "te-IN", label: "Telugu" },
        { code: "kn-IN", label: "Kannada" },
        { code: "ml-IN", label: "Malayalam" },
        { code: "or-IN", label: "Odia" },
        { code: "ar-SA", label: "Arabic" },
        { code: "he-IL", label: "Hebrew" },
        { code: "el-GR", label: "Greek" },
        { code: "ru-RU", label: "Russian" },
        { code: "th-TH", label: "Thai" },
        { code: "zh-CN", label: "Chinese (Simplified)" },
        { code: "ja-JP", label: "Japanese" },
        { code: "ko-KR", label: "Korean" }
    ];

    const scriptDefaults = [
        { ranges: [[0x0590, 0x05ff]], language: "he-IL", direction: "rtl" },
        { ranges: [[0x0600, 0x06ff], [0x0750, 0x077f], [0x08a0, 0x08ff]], language: "ar-SA", direction: "rtl" },
        { ranges: [[0x0900, 0x097f]], language: "sa-IN", direction: "ltr" },
        { ranges: [[0x0980, 0x09ff]], language: "bn-IN", direction: "ltr" },
        { ranges: [[0x0a00, 0x0a7f]], language: "pa-IN", direction: "ltr" },
        { ranges: [[0x0a80, 0x0aff]], language: "gu-IN", direction: "ltr" },
        { ranges: [[0x0b00, 0x0b7f]], language: "or-IN", direction: "ltr" },
        { ranges: [[0x0b80, 0x0bff]], language: "ta-IN", direction: "ltr" },
        { ranges: [[0x0c00, 0x0c7f]], language: "te-IN", direction: "ltr" },
        { ranges: [[0x0c80, 0x0cff]], language: "kn-IN", direction: "ltr" },
        { ranges: [[0x0d00, 0x0d7f]], language: "ml-IN", direction: "ltr" },
        { ranges: [[0x0e00, 0x0e7f]], language: "th-TH", direction: "ltr" },
        { ranges: [[0x0370, 0x03ff]], language: "el-GR", direction: "ltr" },
        { ranges: [[0x0400, 0x052f]], language: "ru-RU", direction: "ltr" },
        { ranges: [[0x3040, 0x30ff], [0x31f0, 0x31ff]], language: "ja-JP", direction: "ltr" },
        { ranges: [[0xac00, 0xd7af], [0x1100, 0x11ff]], language: "ko-KR", direction: "ltr" },
        { ranges: [[0x3400, 0x4dbf], [0x4e00, 0x9fff], [0xf900, 0xfaff]], language: "zh-CN", direction: "ltr" },
        {
            ranges: [
                [0x0041, 0x005a],
                [0x0061, 0x007a],
                [0x00c0, 0x024f],
                [0x1e00, 0x1eff]
            ],
            language: "en-US",
            direction: "ltr"
        }
    ];

    /*
     * All alphabets, numbers, and custom text use this shared animation profile.
     * Add a language pack; do not add an animation implementation for that language.
     */
    const writingAnimation = Object.freeze({
        minimumDurationMs: 1600,
        durationPerGraphemeMs: 285,
        maximumDurationMs: 4400,
        maximumTextWidth: 820,
        singleGraphemeSize: 280,
        multipleGraphemeSize: 250,
        minimumTextSize: 18,
        brushRoughness: 7,
        inkTextureAmount: 1.2
    });

    global.AlphabetData = {
        alphabets,
        languageOptions,
        scriptDefaults,
        writingAnimation,
        registerAlphabet
    };
})(window);
