
(function(){
  const q = document.querySelector('[data-search]');
  const cards = [...document.querySelectorAll('[data-artist-card]')];
  if(!q) return;
  q.addEventListener('input', () => {
    const v = q.value.trim().toLowerCase();
    cards.forEach(c => {
      const hay = (c.getAttribute('data-hay') || '').toLowerCase();
      c.style.display = (!v || hay.includes(v)) ? '' : 'none';
    });
  });
})();
