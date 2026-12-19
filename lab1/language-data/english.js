(function registerEnglish(global) {
    "use strict";

    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const pronunciations = Object.fromEntries(
        letters.flatMap((letter) => [
            [letter, letter],
            [letter.toLowerCase(), letter]
        ])
    );

    global.AlphabetData.registerAlphabet({
        id: "english-alphabet",
        language: "en-US",
        htmlLanguage: "en",
        title: "English Alphabet",
        subtitle: "Choose an upper-case or lower-case letter to practise.",
        speech: {
            fallbacks: ["en-US", "en-IN", "en-GB", "en"],
            preferredVoiceNames: ["Microsoft Zira", "Microsoft Aria", "Microsoft David", "Microsoft"],
            excludedVoiceNames: ["Google"],
            preferLocalVoice: true,
            rate: 0.68,
            minimumDurationMs: 1100
        },
        pronunciations,
        sections: [
            {
                id: "uppercase",
                title: "Uppercase letters",
                layout: "grid",
                tileStyle: "vowel",
                items: letters
            },
            {
                id: "lowercase",
                title: "Lowercase letters",
                layout: "grid",
                tileStyle: "consonant",
                items: letters.map((letter) => letter.toLowerCase())
            }
        ]
    });
})(window);
