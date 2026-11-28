(() => {
    "use strict";

    const main = document.querySelector(".guide-content");
    const guideTitle = document.title;
    const panels = new Map(Array.from(main.querySelectorAll("section"), panel => [panel.id, panel]));
    const home = document.querySelector(".home-link");
    const menu = document.getElementById("section-menu");
    const menuHeading = document.getElementById("menu-heading");
    const updatedNote = document.querySelector(".guide-updated");
    const stepsHeading = document.getElementById("steps-heading");
    const toggle = document.getElementById("sections-toggle");
    const smallScreen = window.matchMedia("(max-width: 47.99rem)");
    const viewer = document.getElementById("screenshot-viewer");
    const sectionLinks = Array.from(document.querySelectorAll("#section-menu a, [data-guide-link]"), link => ({
        link,
        panel: panels.get(link.hash.slice(1))
    }));
    const audiences = {
        student: {label: "Student guide", steps: "Steps for Exam Day"},
        teacher: {label: "Teacher guide", steps: "Steps for Students"}
    };

    function readRoute() {
        const [first, second, ...extra] = location.hash.slice(1).split("/");
        if (Object.hasOwn(audiences, first) && !extra.length) {
            const panel = panels.get(second || first + "-info");
            if (panel && panel.id !== "home" && (!panel.dataset.audience || panel.dataset.audience === first)) {
                return {panel, audience: first};
            }
        } else if (!second && !extra.length) {
            const panel = panels.get(first);
            // A shared bookmark from the original tutorial opens the student walkthrough.
            if (panel && panel.id !== "home") return {panel, audience: panel.dataset.audience || "student"};
        }
        return {panel: panels.get("home"), audience: null};
    }

    function pageHash(panel, audience) {
        if (panel.id === "home" || panel.dataset.audience) return "#" + panel.id;
        return "#" + audience + "/" + panel.id;
    }

    function setMenuOpen(open) {
        toggle.setAttribute("aria-expanded", String(open));
        menu.classList.toggle("is-open", open);
    }

    function showPage(moveFocus) {
        const {panel, audience} = readRoute();
        const hash = pageHash(panel, audience);
        if (location.hash && location.hash !== hash) history.replaceState(history.state, "", hash);
        if (viewer.open) viewer.close();
        setMenuOpen(false);

        for (const entry of panels.values()) entry.hidden = entry !== panel;
        main.classList.toggle("with-menu", Boolean(audience));
        menu.hidden = !audience;
        toggle.hidden = !audience;
        if (audience) {
            home.removeAttribute("aria-current");
            menuHeading.textContent = audiences[audience].label;
            stepsHeading.textContent = audiences[audience].steps;
            for (const item of sectionLinks) {
                const allowed = !item.panel.dataset.audience || item.panel.dataset.audience === audience;
                item.link.hidden = !allowed;
                if (allowed) item.link.setAttribute("href", pageHash(item.panel, audience));
                if (item.panel === panel) item.link.setAttribute("aria-current", "page");
                else item.link.removeAttribute("aria-current");
            }
        } else {
            home.setAttribute("aria-current", "page");
        }

        const heading = panel.querySelector("h2");
        (audience ? menuHeading : heading).before(updatedNote);
        document.title = audience ? heading.textContent + " | " + guideTitle : guideTitle;
        if (moveFocus) {
            heading.focus({preventScroll: true});
            window.scrollTo(0, 0);
        }
    }

    showPage(false);
    window.addEventListener("hashchange", () => showPage(true));
    toggle.addEventListener("click", () => setMenuOpen(!menu.classList.contains("is-open")));
    menu.addEventListener("click", event => {
        const link = event.target.closest("a");
        if (link && link.hash === location.hash && event.button === 0 &&
            !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
            event.preventDefault();
            showPage(true);
        }
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && menu.classList.contains("is-open")) {
            setMenuOpen(false);
            toggle.focus();
        }
    });
    function dismissMenuOutside(event) {
        if (menu.classList.contains("is-open") && !menu.contains(event.target) && !toggle.contains(event.target)) {
            setMenuOpen(false);
        }
    }
    document.addEventListener("click", dismissMenuOutside);
    document.addEventListener("focusin", dismissMenuOutside);
    smallScreen.addEventListener("change", () => {
        if (smallScreen.matches && menu.contains(document.activeElement)) toggle.focus();
        setMenuOpen(false);
    });

    const imageSize = document.getElementById("image-size");
    const imageViewport = viewer.querySelector(".image-viewport");

    function setZoom(zoomed) {
        viewer.classList.toggle("zoomed", zoomed);
        imageSize.textContent = zoomed ? "Fit to screen" : "Enlarge";
        imageViewport.scrollLeft = 0;
        imageViewport.scrollTop = 0;
        const target = imageViewport.querySelector(".zoom-target");
        if (zoomed && target) {
            const field = target.getBoundingClientRect();
            const viewport = imageViewport.getBoundingClientRect();
            const inset = Math.max(12, (imageViewport.clientWidth - field.width) / 2);
            imageViewport.scrollLeft = field.left - viewport.left - inset;
            imageViewport.scrollTop = field.top - viewport.top - (imageViewport.clientHeight - field.height) / 2;
        }
    }
    main.addEventListener("click", event => {
        const link = event.target.closest("a.screenshot");
        if (!link || !viewer.showModal || event.button !== 0 ||
            event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;

        event.preventDefault();
        const thumbnail = link.querySelector("img, svg");
        document.getElementById("viewer-title").textContent = link.querySelector(".image-caption span").textContent;
        const detail = thumbnail.cloneNode(true);
        let detailWidth = Number(thumbnail.getAttribute("width"));
        if (detail instanceof HTMLImageElement) {
            detail.removeAttribute("loading");
            detail.src = link.href;
            detailWidth = Math.round((thumbnail.naturalWidth || detailWidth) * 1.6);
        }
        imageViewport.replaceChildren(detail);
        viewer.style.setProperty("--detail-width", detailWidth + "px");
        viewer.showModal();
        setZoom(true);
    });
    imageSize.addEventListener("click", () => setZoom(!viewer.classList.contains("zoomed")));
    document.getElementById("close-image").addEventListener("click", () => viewer.close());
})();
