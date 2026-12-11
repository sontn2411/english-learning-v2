document.addEventListener('DOMContentLoaded', () => {
  const tabButtons = document.querySelectorAll('.js-settings-tab-btn');
  const geminiPanel = document.getElementById('settings-panel-gemini');
  const logsPanel = document.getElementById('settings-panel-logs');

  if (!tabButtons.length || !geminiPanel || !logsPanel) return;

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.settingsTab === 'logs' ? 'logs' : 'gemini';
      const isLogs = targetTab === 'logs';

      geminiPanel.classList.toggle('hidden', isLogs);
      logsPanel.classList.toggle('hidden', !isLogs);

      tabButtons.forEach((b) => {
        const active = b.dataset.settingsTab === targetTab;
        b.setAttribute('aria-selected', String(active));
        b.classList.toggle('bg-[#8B4513]', active);
        b.classList.toggle('text-amber-50', active);
        b.classList.toggle('shadow-sm', active);
        b.classList.toggle('text-amber-50/90', !active);
        b.classList.toggle('hover:bg-white/15', !active);
      });
    });
  });
});
