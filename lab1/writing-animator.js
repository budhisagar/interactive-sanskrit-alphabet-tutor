(function initialiseWritingAnimator(global) {
    "use strict";

    const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
    const DEFAULT_OPTIONS = Object.freeze({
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

    class WritingAnimator {
        constructor(
            svg,
            languageHelper,
            onComplete,
            options = {},
            onActivate = null
        ) {
            this.svg = svg;
            this.languageHelper = languageHelper;
            this.onComplete = onComplete;
            this.onActivate = onActivate;
            this.options = {
                ...DEFAULT_OPTIONS,
                ...options
            };
            this.frameId = null;
            this.currentText = "";
            this.currentLanguage = "auto";
            this.fallbackLanguage = "en-US";
            this.lastTouchActivationAt = -Infinity;
            this.bindActivation();
        }

        bindActivation() {
            if (!this.onActivate) {
                return;
            }

            this.svg.addEventListener("pointerup", (event) => {
                if (event.pointerType !== "touch" && event.pointerType !== "pen") {
                    return;
                }
                this.lastTouchActivationAt = global.performance.now();
                this.activate();
            });
            this.svg.addEventListener("click", () => {
                if (global.performance.now() - this.lastTouchActivationAt < 500) {
                    return;
                }
                this.activate();
            });
            this.svg.addEventListener("keydown", (event) => {
                if (event.key !== "Enter" && event.key !== " ") {
                    return;
                }
                event.preventDefault();
                if (!event.repeat) {
                    this.activate();
                }
            });
        }

        activate() {
            if (this.onActivate) {
                this.onActivate(this.currentText);
            }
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
            this.svg.setAttribute(
                "aria-label",
                `Replay ${text} and read it aloud`
            );

            const title = this.createSvgElement("title");
            title.textContent = `Writing animation for ${text}`;
            const description = this.createSvgElement("desc");
            description.textContent = `${text} is revealed by a moving pen in solid ink.`;

            const definitions = this.createSvgElement("defs");
            const direction = this.languageHelper.directionFor(
                language,
                text,
                fallbackLanguage
            );
            const brushGradient = this.createBrushGradient(direction);
            const roughEdgeFilter = this.createRoughEdgeFilter();
            const inkTextureFilter = this.createInkTextureFilter();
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

            const nib = this.createPenNib();
            this.svg.replaceChildren(title, description, definitions, guide, ink, nib);

            this.fitText(guide, ink);
            const bounds = ink.getBBox();
            const padding = Math.max(18, Math.min(34, bounds.width * 0.08));
            const startX = Math.max(4, bounds.x - padding);
            const endX = Math.min(
                996,
                bounds.x + bounds.width + padding
            );

            reveal.setAttribute(
                "x",
                direction === "rtl"
                    ? endX.toFixed(2)
                    : startX.toFixed(2)
            );
            this.animate(reveal, nib, bounds, startX, endX, direction);
        }

        createBrushGradient(direction) {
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
            return brushGradient;
        }

        createRoughEdgeFilter() {
            const roughEdgeFilter = this.createSvgElement("filter", {
                id: "writing-rough-edge",
                x: "-5%",
                y: "-10%",
                width: "110%",
                height: "120%"
            });
            roughEdgeFilter.append(
                this.createSvgElement("feTurbulence", {
                    type: "fractalNoise",
                    baseFrequency: "0.018 0.11",
                    numOctaves: "2",
                    seed: "17",
                    result: "edgeNoise"
                }),
                this.createSvgElement("feDisplacementMap", {
                    in: "SourceGraphic",
                    in2: "edgeNoise",
                    scale: String(this.options.brushRoughness),
                    xChannelSelector: "R",
                    yChannelSelector: "G"
                })
            );
            return roughEdgeFilter;
        }

        createInkTextureFilter() {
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
                    scale: String(this.options.inkTextureAmount),
                    xChannelSelector: "R",
                    yChannelSelector: "B"
                })
            );
            return inkTextureFilter;
        }

        createPenNib() {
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
            return nib;
        }

        fitText(...elements) {
            const startingSize = this.graphemeCount(this.currentText) === 1
                ? this.options.singleGraphemeSize
                : this.options.multipleGraphemeSize;
            for (const element of elements) {
                element.style.fontSize = `${startingSize}px`;
            }

            const measuredWidth = elements[0].getComputedTextLength();
            const fittedSize = measuredWidth > this.options.maximumTextWidth
                ? Math.max(
                    this.options.minimumTextSize,
                    startingSize * (this.options.maximumTextWidth / measuredWidth)
                )
                : startingSize;

            for (const element of elements) {
                element.style.fontSize = `${fittedSize}px`;
            }
        }

        animate(reveal, nib, bounds, startX, endX, direction) {
            const reducedMotion = global.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches;
            const duration = reducedMotion
                ? 0
                : Math.min(
                    this.options.maximumDurationMs,
                    Math.max(
                        this.options.minimumDurationMs,
                        940 + (
                            this.graphemeCount(this.currentText) *
                            this.options.durationPerGraphemeMs
                        )
                    )
                );
            const startTime = global.performance.now();
            const travelWidth = Math.max(1, endX - startX);
            const strokePasses = Math.max(
                2,
                this.graphemeCount(this.currentText) * 2
            );

            const drawFrame = (now) => {
                const elapsed = duration === 0
                    ? 1
                    : Math.min(1, (now - startTime) / duration);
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
                const cycle = (
                    elapsed * strokePasses * Math.PI * 2
                ) + (Math.PI / 5);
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
                    `translate(${leadingX.toFixed(2)} ${penY.toFixed(2)}) ` +
                    `scale(${horizontalMirror} 1) rotate(${penTilt.toFixed(2)})`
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
            this.render(
                this.currentText,
                this.currentLanguage,
                this.fallbackLanguage
            );
        }

        cancel() {
            if (this.frameId !== null) {
                global.cancelAnimationFrame(this.frameId);
                this.frameId = null;
            }
        }

        graphemeCount(text) {
            return this.languageHelper.graphemeCount(text);
        }
    }

    global.LearningComponents = {
        ...(global.LearningComponents || {}),
        WritingAnimator
    };
})(window);
