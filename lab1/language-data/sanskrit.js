(function registerSanskrit(global) {
    "use strict";

    global.AlphabetData.registerAlphabet({
        id: "sanskrit",
        language: "sa-IN",
        htmlLanguage: "sa",
        title: "संस्कृत वर्णमाला",
        subtitle: "Choose a character to watch it write, then hear it aloud.",
        speech: {
            fallbacks: ["sa-IN", "hi-IN", "hi"],
            // Prefer the available female Hindi voice, then try the previous male voice.
            preferredVoiceNames: ["Microsoft Kalpana", "Microsoft Hemant", "Microsoft"],
            excludedVoiceNames: ["Google"],
            preferLocalVoice: true,
            rate: 0.62,
            minimumDurationMs: 1100
        },
        pronunciations: {
            "ऋ": "रि",
            "ॠ": "री",
            "ऌ": "लृ",
            "अं": "अम्",
            "अः": "अहः"
        },
        /*
         * The reference tutor uses prerecorded audio, not TTS. Add your own
         * licensed files here when available, for example:
         * audioFiles: { "अ": "audio/sanskrit/a.webm" }
         */
        audioFiles: {
            "अ": "audio/sanskrit/pronunciation-अ.webm",
            "आ": "audio/sanskrit/pronunciation-आ.webm",
            "इ": "audio/sanskrit/pronunciation-इ.webm",
            "ई": "audio/sanskrit/pronunciation-ई.webm",
            "उ": "audio/sanskrit/pronunciation-उ.webm",
            "ऊ": "audio/sanskrit/pronunciation-ऊ.webm",
            // "ऋ": "audio/sanskrit/pronunciation-ऋ.webm",
            // "ॠ": "audio/sanskrit/pronunciation-ॠ.webm",
            // "ऌ": "audio/sanskrit/pronunciation-ऌ.webm",
            // "ए": "audio/sanskrit/pronunciation-ए.webm",
            // "ऐ": "audio/sanskrit/pronunciation-ऐ.webm",
            // "ओ": "audio/sanskrit/pronunciation-ओ.webm",
            // "औ": "audio/sanskrit/pronunciation-औ.webm",
            // "अं": "audio/sanskrit/pronunciation-अं.webm",
            // "अः": "audio/sanskrit/pronunciation-अः.webm"
        },
        sections: [
            {
                id: "vowels",
                title: "स्वर (Vowels) & अयोगवाह",
                layout: "grid",
                tileStyle: "vowel",
                items: ["अ", "आ", "इ", "ई", "उ", "ऊ", "ऋ", "ॠ", "ऌ", "ए", "ऐ", "ओ", "औ", "अं", "अः"]
            },
            {
                id: "classified-consonants",
                title: "वर्गीय व्यंजन (Classified Consonants)",
                layout: "rows",
                rows: [
                    ["क", "ख", "ग", "घ", "ङ"],
                    ["च", "छ", "ज", "झ", "ञ"],
                    ["ट", "ठ", "ड", "ढ", "ण"],
                    ["त", "थ", "द", "ध", "न"],
                    ["प", "फ", "ब", "भ", "म"]
                ]
            },
            {
                id: "remaining-consonants",
                title: "अवर्गीय व्यंजन & संयुक्त अक्षर",
                layout: "grid",
                tileStyle: "consonant",
                items: ["य", "र", "ल", "व", "श", "ष", "स", "ह", "क्ष", "त्र", "ज्ञ"]
            }
        ]
    });
})(window);
