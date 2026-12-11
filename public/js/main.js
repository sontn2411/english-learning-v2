document.addEventListener('DOMContentLoaded', () => {
  const toggleBtn = document.getElementById('menu-toggle-btn');
  const closeBtn = document.getElementById('menu-close-btn');
  const overlay = document.getElementById('fantasy-menu-overlay');

  if (!toggleBtn || !overlay) return;

  function openMenu() {
    overlay.classList.remove('hidden', 'is-open');
    overlay.classList.add('flex');
    void overlay.offsetWidth;
    overlay.classList.add('is-open');
    toggleBtn.setAttribute('aria-expanded', 'true');
  }

  function closeMenu() {
    overlay.classList.remove('flex', 'is-open');
    overlay.classList.add('hidden');
    toggleBtn.setAttribute('aria-expanded', 'false');
  }

  toggleBtn.addEventListener('click', () => {
    const isOpen = !overlay.classList.contains('hidden');
    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', closeMenu);
  }

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !overlay.classList.contains('hidden')) {
      closeMenu();
    }
  });
});

// Custom Fantasy Select component
document.addEventListener('DOMContentLoaded', () => {
  const selects = Array.from(document.querySelectorAll('.js-fantasy-select'));
  if (!selects.length) return;

  function closeAllSelects(except = null) {
    selects.forEach((sel) => {
      if (sel === except) return;
      const menu = sel.querySelector('.js-fantasy-select-menu');
      const trigger = sel.querySelector('.js-fantasy-select-trigger');
      const arrow = sel.querySelector('.js-fantasy-select-arrow');
      if (menu) menu.classList.add('hidden');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
      if (arrow) arrow.classList.remove('rotate-180');
    });
  }

  selects.forEach((sel) => {
    const trigger = sel.querySelector('.js-fantasy-select-trigger');
    const menu = sel.querySelector('.js-fantasy-select-menu');
    const arrow = sel.querySelector('.js-fantasy-select-arrow');
    const input = sel.querySelector('.js-fantasy-select-input');
    const labelEl = sel.querySelector('.js-fantasy-select-label');
    const options = Array.from(sel.querySelectorAll('.js-fantasy-select-option'));

    if (!trigger || !menu || !input || !labelEl) return;

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menu.classList.contains('hidden');
      closeAllSelects(willOpen ? sel : null);
      menu.classList.toggle('hidden', !willOpen);
      trigger.setAttribute('aria-expanded', String(willOpen));
      if (arrow) arrow.classList.toggle('rotate-180', willOpen);
    });

    options.forEach((optBtn) => {
      optBtn.addEventListener('click', () => {
        const val = optBtn.dataset.value ?? '';
        const lbl = optBtn.dataset.label ?? '';
        input.value = val;
        labelEl.textContent = lbl;

        options.forEach((o) => {
          const isActive = o === optBtn;
          o.classList.toggle('bg-[#8B4513]', isActive);
          o.classList.toggle('text-amber-50', isActive);
          o.classList.toggle('font-semibold', isActive);
          o.classList.toggle('text-[#3B1F0E]', !isActive);
        });

        closeAllSelects();
      });
    });
  });

  document.addEventListener('click', () => closeAllSelects());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllSelects();
  });
});

// Toast notifications manager
document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('toast-container');

  function bindToastBehavior(toastEl, durationMs = 4500) {
    if (!toastEl || toastEl.dataset.toastBound === '1') return;
    toastEl.dataset.toastBound = '1';

    let timerId = null;

    function dismiss() {
      if (timerId) clearTimeout(timerId);
      toastEl.classList.add('opacity-0', 'translate-x-4');
      window.setTimeout(() => toastEl.remove(), 280);
    }

    const closeBtn = toastEl.querySelector('.js-toast-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', dismiss);
    }

    toastEl.addEventListener('mouseenter', () => {
      if (timerId) {
        clearTimeout(timerId);
        timerId = null;
      }
    });

    toastEl.addEventListener('mouseleave', () => {
      if (!timerId) {
        timerId = window.setTimeout(dismiss, 2200);
      }
    });

    timerId = window.setTimeout(dismiss, durationMs);
  }

  window.showToast = (message, type = 'success', durationMs = 4500) => {
    if (!container || !message) return;
    const isError = type === 'error';
    const toast = document.createElement('div');
    toast.setAttribute('role', isError ? 'alert' : 'status');
    toast.dataset.toastType = isError ? 'error' : 'success';
    toast.className = [
      'js-toast pointer-events-auto flex items-start gap-3 rounded-2xl border-2 bg-[#FFFDF7]/95 backdrop-blur-md px-4 py-3 shadow-[0_10px_28px_rgba(15,23,42,0.22)] transition-all duration-300 opacity-0 translate-x-4',
      isError ? 'border-[#EF4444] text-[#991B1B]' : 'border-[#22C55E] text-[#14532D]'
    ].join(' ');

    const icon = document.createElement('span');
    icon.className = [
      'shrink-0 mt-0.5 w-6 h-6 rounded-full text-white flex items-center justify-center text-xs font-bold shadow-xs',
      isError ? 'bg-[#EF4444]' : 'bg-[#22C55E]'
    ].join(' ');
    icon.textContent = isError ? '!' : '✓';

    const text = document.createElement('p');
    text.className = 'flex-1 text-xs sm:text-sm font-medium leading-snug select-text';
    text.textContent = message;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = [
      'js-toast-close shrink-0 text-sm font-bold leading-none p-0.5 cursor-pointer',
      isError ? 'text-[#B91C1C]/70 hover:text-[#991B1B]' : 'text-[#15803D]/70 hover:text-[#14532D]'
    ].join(' ');
    closeBtn.setAttribute('aria-label', 'Đóng thông báo');
    closeBtn.textContent = '✕';

    toast.append(icon, text, closeBtn);
    container.appendChild(toast);

    window.requestAnimationFrame(() => {
      toast.classList.remove('opacity-0', 'translate-x-4');
    });

    bindToastBehavior(toast, durationMs);
  };

  document.querySelectorAll('.js-toast').forEach((toastEl) => {
    bindToastBehavior(toastEl);
  });

  // Dọn query ?notice= và ?error= trên URL sau khi đã hiển thị toast để F5 không hiện lại
  if (window.location.search && window.history?.replaceState) {
    const url = new URL(window.location.href);
    if (url.searchParams.has('notice') || url.searchParams.has('error')) {
      url.searchParams.delete('notice');
      url.searchParams.delete('error');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
  }
});
