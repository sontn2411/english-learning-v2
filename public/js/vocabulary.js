document.addEventListener('DOMContentLoaded', () => {
  const toggleBtn = document.getElementById('toggle-add-topic-btn');
  const form = document.getElementById('add-topic-form');
  if (toggleBtn && form) {
    toggleBtn.addEventListener('click', () => {
      form.classList.toggle('hidden');
      if (!form.classList.contains('hidden')) {
        const input = form.querySelector('input[name="name"]');
        if (input) input.focus();
      }
    });
  }
});
