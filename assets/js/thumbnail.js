const button  = document.getElementById('hide');
let   preview = document.querySelector('.thumbnail_preview');
const master  = document.querySelector('.sync_thumbnail_preview');

if (preview) {
  const MAX_DRIFT     = 0.1;
  const CROSSFADE_MIN = 0.3;
  const FADE_MS       = 400;

  let masterVisible = false;
  let fading = false;

  function masterIsActive() {
    return !!master && masterVisible && !master.paused && master.duration > 0;
  }

  function drift(a, b, dur) {
    const d = Math.abs(a - b);
    return Math.min(d, dur - d);
  }

  function crossfade() {
    fading = true;
    const old  = preview;
    const next = old.cloneNode(true);

    next.removeAttribute('autoplay');
    next.style.opacity = '0';
    next.style.transition = `opacity ${FADE_MS}ms ease`;

    const abort = () => { next.remove(); fading = false; };
    const timeout = setTimeout(abort, 3000);

    next.addEventListener('loadeddata', () => {
      if (masterIsActive())               next.currentTime = master.currentTime % next.duration;
      else if (forcedTime !== undefined)  next.currentTime = forcedTime;
      else                                next.currentTime = 0;
    }, { once: true });

    next.addEventListener('seeked', () => {
      next.play().then(() => {
        clearTimeout(timeout);
        requestAnimationFrame(() => { next.style.opacity = '1'; });

        setTimeout(() => {
          previewIO.unobserve(old);
          previewIO.observe(next);
          preview = next;
          old.remove();
          next.style.transition = '';
          fading = false;
        }, FADE_MS + 50);
      }).catch(abort);
    }, { once: true });

    old.after(next);
  }

  function syncPreview() {
    if (fading || !preview.duration) return;

    if (!masterIsActive()) {
      if (preview.paused) preview.play().catch(() => {});
      return;
    }

    const target = master.currentTime % preview.duration;
    const d = drift(preview.currentTime, target, preview.duration);

    if (d > CROSSFADE_MIN) {
      crossfade();
    } else if (d > MAX_DRIFT) {
      preview.currentTime = target;
    }

    preview.playbackRate = master.playbackRate;
    if (preview.paused) preview.play().catch(() => {});
  }

  const previewIO = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) syncPreview();
  }, { threshold: 0.01 });
  previewIO.observe(preview);

  if (master) {
    new IntersectionObserver(entries => {
      masterVisible = entries[entries.length - 1].isIntersecting;
      syncPreview();
    }, { threshold: 0.01 }).observe(master);

    ['play', 'playing', 'pause', 'seeked', 'ratechange'].forEach(evt =>
      master.addEventListener(evt, syncPreview)
    );
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncPreview();
  });

  setInterval(syncPreview, 500);

  if (button) {
    button.addEventListener('click', () => {
      const open = document.body.classList.toggle('hided');
      button.setAttribute('aria-expanded', open);

      if (open) {
        if (!fading) crossfade(0);
        preview.play().catch(() => {});
        if (master) {
          master.currentTime = 0;
          master.play().catch(() => {});
        }
      } else if (master) {
        master.pause();
      }
    });
  }
}