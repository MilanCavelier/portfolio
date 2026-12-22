let width;

function freezeheight() {
  if (window.innerWidth === width) return;
  width = window.innerWidth;
  document.documentElement.style.setProperty('--height', `${window.innerHeight}px`);
}

freezeheight();
window.addEventListener('resize', freezeheight);