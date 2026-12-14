let activeMenuCleanup: (() => void) | null = null;

function closeActiveMenu(): void {
  if (activeMenuCleanup) {
    activeMenuCleanup();
    activeMenuCleanup = null;
  }
}

export function enhanceSelects(container: HTMLElement): void {
  closeActiveMenu();

  const selects = container.querySelectorAll<HTMLSelectElement>("select:not([data-fantasy-enhanced])");
  selects.forEach((select) => {
    select.dataset.fantasyEnhanced = "true";

    const wrapper = document.createElement("div");
    wrapper.className = "fantasy-select";
    if (select.classList.contains("vocab-select")) wrapper.classList.add("is-compact");

    select.parentNode?.insertBefore(wrapper, select);
    wrapper.appendChild(select);
    select.classList.add("fantasy-native-select");
    select.tabIndex = -1;
    select.setAttribute("aria-hidden", "true");

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "fantasy-select-trigger";
    trigger.disabled = select.disabled;
    if (select.disabled) wrapper.classList.add("is-disabled");
    const ariaLabel = select.getAttribute("aria-label");
    if (ariaLabel) trigger.setAttribute("aria-label", ariaLabel);
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");

    const labelSpan = document.createElement("span");
    labelSpan.className = "fantasy-select-label";

    const arrowSpan = document.createElement("span");
    arrowSpan.className = "fantasy-select-arrow";
    arrowSpan.innerHTML = `<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 4.25L6 7.75L9.5 4.25" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

    trigger.appendChild(labelSpan);
    trigger.appendChild(arrowSpan);
    wrapper.appendChild(trigger);

    const syncLabel = () => {
      const selectedOpt = select.options[select.selectedIndex];
      labelSpan.textContent = selectedOpt ? selectedOpt.textContent ?? "" : "";
    };
    syncLabel();

    const openMenu = () => {
      closeActiveMenu();

      const menu = document.createElement("div");
      menu.className = "fantasy-select-menu";
      menu.setAttribute("role", "listbox");

      const optionButtons: HTMLButtonElement[] = [];
      Array.from(select.options).forEach((opt, idx) => {
        const optBtn = document.createElement("button");
        optBtn.type = "button";
        optBtn.className = "fantasy-select-option";
        optBtn.setAttribute("role", "option");
        const isSelected = idx === select.selectedIndex;
        if (isSelected) optBtn.classList.add("is-selected");
        optBtn.setAttribute("aria-selected", String(isSelected));
        optBtn.innerHTML = `
          <span class="fantasy-select-opt-text"></span>
          <span class="fantasy-select-check">${isSelected ? "✓" : ""}</span>
        `;
        const textEl = optBtn.querySelector(".fantasy-select-opt-text");
        if (textEl) textEl.textContent = opt.textContent ?? "";

        optBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const changed = select.value !== opt.value;
          select.value = opt.value;
          syncLabel();
          closeActiveMenu();
          trigger.focus();
          if (changed) {
            select.dispatchEvent(new Event("change", { bubbles: true }));
          }
        });

        optionButtons.push(optBtn);
        menu.appendChild(optBtn);
      });

      document.body.appendChild(menu);

      const rect = trigger.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const menuHeight = Math.min(240, menu.scrollHeight + 8);
      const openUpward = spaceBelow < menuHeight && rect.top > spaceBelow;

      menu.style.left = `${rect.left}px`;
      menu.style.minWidth = `${rect.width}px`;
      menu.style.maxWidth = `${Math.max(rect.width, 280)}px`;
      if (openUpward) {
        menu.style.bottom = `${window.innerHeight - rect.top + 6}px`;
      } else {
        menu.style.top = `${rect.bottom + 6}px`;
      }

      wrapper.classList.add("is-open");
      trigger.setAttribute("aria-expanded", "true");
      const initialFocusIdx = Math.max(0, select.selectedIndex);
      optionButtons[initialFocusIdx]?.focus();

      const onOutside = (ev: MouseEvent) => {
        const target = ev.target as Node | null;
        if (target && (wrapper.contains(target) || menu.contains(target))) return;
        closeActiveMenu();
      };
      const onKey = (ev: KeyboardEvent) => {
        if (ev.key === "Escape") {
          closeActiveMenu();
          trigger.focus();
          return;
        }
        if (optionButtons.length === 0) return;
        const currentIdx = optionButtons.indexOf(document.activeElement as HTMLButtonElement);
        if (ev.key === "ArrowDown") {
          ev.preventDefault();
          const nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % optionButtons.length;
          optionButtons[nextIdx]?.focus();
        } else if (ev.key === "ArrowUp") {
          ev.preventDefault();
          const prevIdx = currentIdx <= 0 ? optionButtons.length - 1 : currentIdx - 1;
          optionButtons[prevIdx]?.focus();
        } else if (ev.key === "Home") {
          ev.preventDefault();
          optionButtons[0]?.focus();
        } else if (ev.key === "End") {
          ev.preventDefault();
          optionButtons[optionButtons.length - 1]?.focus();
        }
      };
      const onScrollOrResize = (ev: Event) => {
        if (ev.type === "scroll" && ev.target instanceof Node && menu.contains(ev.target)) return;
        closeActiveMenu();
      };

      document.addEventListener("mousedown", onOutside);
      document.addEventListener("keydown", onKey);
      window.addEventListener("scroll", onScrollOrResize, true);
      window.addEventListener("resize", onScrollOrResize);

      activeMenuCleanup = () => {
        wrapper.classList.remove("is-open");
        trigger.setAttribute("aria-expanded", "false");
        menu.remove();
        document.removeEventListener("mousedown", onOutside);
        document.removeEventListener("keydown", onKey);
        window.removeEventListener("scroll", onScrollOrResize, true);
        window.removeEventListener("resize", onScrollOrResize);
      };
    };

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      if (select.disabled) return;
      if (wrapper.classList.contains("is-open")) {
        closeActiveMenu();
      } else {
        openMenu();
      }
    });

    trigger.addEventListener("keydown", (e) => {
      if (select.disabled) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!wrapper.classList.contains("is-open")) {
          openMenu();
        }
      }
    });
  });
}
