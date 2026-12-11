document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('dict-lookup-form');
  const submitBtn = document.getElementById('dict-submit-btn');
  const btnIcon = document.getElementById('dict-btn-icon');
  const btnLabel = document.getElementById('dict-btn-label');
  const loadingCard = document.getElementById('dict-loading-card');
  const resultCard = document.getElementById('dict-result-card');

  if (!form || !submitBtn) return;

  form.addEventListener('submit', () => {
    submitBtn.disabled = true;
    if (btnIcon) btnIcon.classList.add('animate-spin');
    if (btnLabel) btnLabel.textContent = 'Đang tra...';
    if (resultCard) resultCard.classList.add('hidden');
    if (loadingCard) {
      loadingCard.classList.remove('hidden');
      loadingCard.classList.add('flex');
    }
  });
});
