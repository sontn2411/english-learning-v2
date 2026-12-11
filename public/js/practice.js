// Progressive enhancement for practice forms, tabs, and audio pronunciation
document.addEventListener('DOMContentLoaded', () => {
  const forms = document.querySelectorAll('.js-practice-form');
  forms.forEach((form) => {
    form.addEventListener('submit', () => {
      const externalBtn = form.id
        ? document.querySelector(`button[type="submit"][form="${form.id}"]`)
        : null;
      const btn = form.querySelector('button[type="submit"]') || externalBtn;
      if (btn) {
        btn.disabled = true;
        const modeInput = form.querySelector('input[name="mode"]');
        if (modeInput?.value === 'ai') {
          btn.textContent = 'Đang tạo bằng AI...';
        } else if (modeInput?.value === 'system') {
          btn.textContent = 'Đang tạo đề...';
        } else {
          btn.textContent = 'Đang kiểm tra...';
        }
      }
    });
  });

  const speakButtons = document.querySelectorAll('.js-speak-btn');
  speakButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const rawText = (btn.dataset.speakText || '').trim();
      if (!rawText || !('speechSynthesis' in window)) return;

      // Ưu tiên phát âm từ tiếng Anh trong dấu ngoặc kép nếu có
      const quotedMatch = rawText.match(/["“]([^"”]+)["”]/);
      const speakText = quotedMatch ? quotedMatch[1] : rawText.replace(/_+/g, 'blank');

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(speakText);
      utterance.lang = 'en-US';
      const savedRate = Number(window.localStorage?.getItem('engo_speech_rate'));
      utterance.rate = Number.isFinite(savedRate) && savedRate > 0 ? savedRate : 0.95;
      window.speechSynthesis.speak(utterance);
    });
  });

  // Chuyển đổi qua lại giữa tab Hệ thống và tab AI
  const tabButtons = document.querySelectorAll('.js-practice-tab-btn');
  const systemPanel = document.getElementById('practice-panel-system');
  const aiPanel = document.getElementById('practice-panel-ai');

  if (tabButtons.length && systemPanel && aiPanel) {
    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetTab = btn.dataset.practiceTab === 'ai' ? 'ai' : 'system';
        const isAi = targetTab === 'ai';

        systemPanel.classList.toggle('hidden', isAi);
        aiPanel.classList.toggle('hidden', !isAi);

        tabButtons.forEach((b) => {
          const bTab = b.dataset.practiceTab;
          const active = bTab === targetTab;
          b.setAttribute('aria-selected', String(active));

          b.classList.remove(
            'bg-[#8B4513]',
            'text-amber-50',
            'bg-[#4F46E5]',
            'text-white',
            'shadow-sm',
            'text-[#5C3419]',
            'hover:bg-white/60'
          );
          if (active && bTab === 'ai') {
            b.classList.add('bg-[#4F46E5]', 'text-white', 'shadow-sm');
          } else if (active) {
            b.classList.add('bg-[#8B4513]', 'text-amber-50', 'shadow-sm');
          } else {
            b.classList.add('text-[#5C3419]', 'hover:bg-white/60');
          }
        });
      });
    });
  }
});
