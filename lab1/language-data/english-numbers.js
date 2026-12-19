(function registerEnglishNumbers(global) {
    "use strict";

    global.AlphabetData.registerAlphabet({
        id: "english-numbers",
        language: "en-US",
        htmlLanguage: "en",
        title: "English Numbers 0-10",
        subtitle: "Choose a number to watch it write and hear its name.",
        speech: {
            fallbacks: ["en-US", "en-IN", "en-GB", "en"],
            preferredVoiceNames: ["Microsoft Zira", "Microsoft Aria", "Microsoft David", "Microsoft"],
            excludedVoiceNames: ["Google"],
            preferLocalVoice: true,
            rate: 0.66,
            minimumDurationMs: 1100
        },
        pronunciations: {
            "0": "zero",
            "1": "one",
            "2": "two",
            "3": "three",
            "4": "four",
            "5": "five",
            "6": "six",
            "7": "seven",
            "8": "eight",
            "9": "nine",
            "10": "ten"
        },
        sections: [
            {
                id: "numbers",
                title: "Zero to ten",
                layout: "grid",
                tileStyle: "number",
                items: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]
            }
        ]
    });
})(window);
