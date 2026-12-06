(() => {
    const themeKey = "ds-theme";

    // Same storage key and attribute as the design system's useTheme, so the choice is shared with it.
    document.querySelectorAll("[data-theme-switch]").forEach((input) => {
        const theme = document.documentElement.dataset.theme;
        input.checked = theme ? theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
        input.addEventListener("change", () => {
            const selected = input.checked ? "dark" : "light";
            document.documentElement.dataset.theme = selected;
            try { localStorage.setItem(themeKey, selected); } catch { /* storage unavailable */ }
        });
    });

    // Markup of the design-system Tooltip: shown on hover and focus, removed when they end.
    document.querySelectorAll("[data-tooltip]").forEach((anchor) => {
        let tooltip = null;
        const show = () => {
            if (tooltip) return;
            tooltip = document.createElement("span");
            tooltip.className = "ds-tooltip ds-tooltip--top";
            tooltip.setAttribute("role", "tooltip");
            tooltip.textContent = anchor.dataset.tooltip;
            anchor.append(tooltip);
        };
        const hide = () => { tooltip?.remove(); tooltip = null; };
        anchor.addEventListener("mouseenter", show);
        anchor.addEventListener("mouseleave", hide);
        anchor.addEventListener("focusin", show);
        anchor.addEventListener("focusout", hide);
    });

    // Esc closes the delete dialog, like the design-system Dialog.
    const dialogClose = document.querySelector("[data-dialog-close]");
    if (dialogClose) {
        document.addEventListener("keydown", (event) => { if (event.key === "Escape") dialogClose.click(); });
    }

    const testButton = document.querySelector("[data-stream-test]");
    if (testButton) {
        const input = document.getElementById(testButton.dataset.streamTest);
        const error = document.querySelector("[data-stream-test-error]");
        const spinnerTemplate = testButton.querySelector("template");
        const previewMs = 5000;
        let audio = null;

        const stop = () => {
            audio?.pause();
            audio = null;
            testButton.classList.remove("ds-button--loading");
            testButton.removeAttribute("aria-busy");
            testButton.querySelector(".ds-button__spinner")?.remove();
        };
        const fail = () => { stop(); error.hidden = false; };

        testButton.addEventListener("click", () => {
            if (audio) return;
            error.hidden = true;
            const url = input.value.trim();
            if (!url.startsWith("https://")) { fail(); return; }

            audio = new Audio(url);
            testButton.classList.add("ds-button--loading");
            testButton.setAttribute("aria-busy", "true");
            testButton.append(spinnerTemplate.content.cloneNode(true));
            audio.addEventListener("error", fail);
            audio.play().then(() => setTimeout(stop, previewMs), fail);
        });
    }
})();
