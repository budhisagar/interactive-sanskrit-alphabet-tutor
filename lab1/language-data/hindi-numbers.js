(function registerHindiNumbers(global) {
    "use strict";

    global.AlphabetData.registerAlphabet({
        id: "hindi-numbers",
        language: "hi-IN",
        htmlLanguage: "hi",
        title: "हिन्दी अंक ०-१०",
        subtitle: "अंक चुनिए, उसका लेखन देखिए और सुनिए।",
        speech: {
            fallbacks: ["hi-IN", "hi"],
            preferredVoiceNames: ["Microsoft Hemant", "Microsoft Kalpana", "Microsoft"],
            excludedVoiceNames: ["Google"],
            preferLocalVoice: true,
            rate: 0.62,
            minimumDurationMs: 1100
        },
        pronunciations: {
            "०": "शून्य",
            "१": "एक",
            "२": "दो",
            "३": "तीन",
            "४": "चार",
            "५": "पाँच",
            "६": "छह",
            "७": "सात",
            "८": "आठ",
            "९": "नौ",
            "१०": "दस"
        },
        sections: [
            {
                id: "numbers",
                title: "शून्य से दस तक",
                layout: "grid",
                tileStyle: "number",
                items: ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९", "१०"]
            }
        ]
    });
})(window);
