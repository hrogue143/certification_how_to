(() => {
    "use strict";

    // The Captivate slide is 1080 pixels wide. Give smaller windows and touch devices a reading layout.
    const layout = window.matchMedia("(max-width: 1079px), (hover: none) and (pointer: coarse)");
    const reading = layout.matches;
    document.documentElement.classList.add(reading ? "reading-layout" : "slide-layout");

    document.addEventListener("DOMContentLoaded", () => {
        const picker = document.getElementById("section-picker");
        const sections = Array.from(picker.options, option => option.value);

        function linkedSection() {
            return sections.indexOf(location.hash.slice(1));
        }

        // Resizing across the breakpoint starts the other renderer at the same section.
        function changeLayout(event) {
            if (event.matches === reading) return;
            const current = reading ? picker.value : sections[window.cpInfoCurrentSlide - 1];
            if (current) history.replaceState(history.state, "", "#" + current);
            location.reload();
        }
        if (layout.addEventListener) layout.addEventListener("change", changeLayout);
        else layout.addListener(changeLayout);

        if (!reading) {
            window.addEventListener("moduleReadyEvent", () => {
                let requested = linkedSection();
                window.cpAPIEventEmitter.addEventListener("CPAPI_SLIDEENTER", () => {
                    const current = window.cpInfoCurrentSlide - 1;
                    if (requested >= 0 && current !== requested) {
                        const target = requested;
                        requested = -1;
                        // Let Captivate finish entering the first slide before jumping.
                        window.setTimeout(() => { window.cpCmndGotoSlideAndResume = target; }, 0);
                        return;
                    }
                    requested = -1;
                    if (sections[current] && (current > 0 || location.hash)) {
                        history.replaceState(history.state, "", "#" + sections[current]);
                    }
                });
                if (requested >= 0) window.setTimeout(() => window.cp.movie.play(), 0);
                window.addEventListener("hashchange", () => {
                    const target = linkedSection();
                    if (target >= 0) window.cpCmndGotoSlideAndResume = target;
                });
            }, {once: true});
            return;
        }

        const panels = Array.from(document.querySelectorAll(".guide-content > section"));
        const viewer = document.getElementById("screenshot-viewer");

        function showSection(moveFocus) {
            const current = sections[linkedSection()] || sections[0];
            if (viewer.open) viewer.close();
            for (const panel of panels) panel.hidden = panel.id !== current;
            picker.value = current;
            if (moveFocus) {
                document.querySelector("#" + current + " h2").focus({preventScroll: true});
                window.scrollTo(0, 0);
            }
        }

        showSection(false);
        document.documentElement.classList.add("guide-ready");
        picker.addEventListener("change", () => { location.hash = picker.value; });
        window.addEventListener("hashchange", () => showSection(true));

        const image = document.getElementById("full-image");
        const imageSize = document.getElementById("image-size");
        const imageViewport = viewer.querySelector(".image-viewport");

        function setZoom(zoomed) {
            viewer.classList.toggle("zoomed", zoomed);
            imageSize.textContent = zoomed ? "Fit to screen" : "Enlarge";
            imageViewport.scrollLeft = 0;
            imageViewport.scrollTop = 0;
        }
        document.querySelector(".guide-content").addEventListener("click", event => {
            const link = event.target.closest("a.screenshot");
            if (!link || !viewer.showModal || event.button !== 0 ||
                event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;

            event.preventDefault();
            const thumbnail = link.querySelector("img");
            document.getElementById("viewer-title").textContent = link.querySelector(".image-caption span").textContent;
            image.src = link.href;
            image.alt = thumbnail.alt;
            const width = thumbnail.naturalWidth || Number(thumbnail.getAttribute("width"));
            viewer.style.setProperty("--detail-width", Math.round(width * 1.6) + "px");
            viewer.showModal();
            setZoom(true);
        });
        imageSize.addEventListener("click", () => setZoom(!viewer.classList.contains("zoomed")));
        document.getElementById("close-image").addEventListener("click", () => viewer.close());
    });
})();
