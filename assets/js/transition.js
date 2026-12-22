(() => {
  const KEY   = 'transition-pending';
  const root = document.getElementById('transition');
  if (!root) return;

  // Basé sur la taille de l'écran, pas sur celle de la page
  const isPhone = matchMedia('(pointer: coarse)').matches
    && Math.min(screen.width, screen.height) < 768;
  const browser = navigator.vendor === 'Apple Computer, Inc.' ? 'safari' : 'others';

  root.querySelectorAll('video').forEach(video => {
    video.querySelectorAll('source').forEach(source => {
      if (source.dataset.browser !== browser) return source.remove();
      source.src = isPhone ? source.dataset.tMobile : source.dataset.tPc;
      console.log('Transition :', { isPhone, src: source.src });
    });
    video.load();
  });

  const intro = document.getElementById('t-intro');
  const loop  = document.getElementById('t-loop');
  const outro = document.getElementById('t-outro');
  if (!intro || !loop || !outro) return;

  const videos = [intro, loop, outro];
  const html = document.documentElement;
  let busy = false;

  const show = (v) => {
    const prev = videos.find(el => el.classList.contains('show'));
    videos.forEach(el => el.classList.remove('under'));
    videos.forEach(el => el.classList.toggle('show', el === v));
    if (v && prev && prev !== v) prev.classList.add('under');
  };
  const clearUnder = () => videos.forEach(el => el.classList.remove('under'));

  // Resolution (undefined if delay is passed)
  const withTimeout = (p, ms) => {
    let t;
    const timeout = new Promise(r => { t = setTimeout(r, ms); });
    return Promise.race([p, timeout]).finally(() => clearTimeout(t));
  };

  // Max loading/waiting
  const maxWait = (v) =>
    isFinite(v.duration) && v.duration > 0 ? v.duration * 1000 + 500 : 4000;

  const isReady = (v) => v.readyState >= 3;

  const whenReady = (v, ms) => {
    if (isReady(v)) return Promise.resolve(true);
    return withTimeout(
      new Promise(r => v.addEventListener('canplay', () => r(true), { once: true })),
      ms
    ).then(Boolean);
  };

  // Resolution at the end ("error proofing")
  const ended = (v) => new Promise(res => {
    v.addEventListener('ended', res, { once: true });
    v.addEventListener('error', res, { once: true });
  });

  // Resolution when video show
  const firstFrame = (v) => new Promise(r => {
    if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(() => r());
    else v.addEventListener('timeupdate', () => r(), { once: true });
  });

  const play = async (v) => {
    try {
      if (v.currentTime > 0.01) v.currentTime = 0;
      show(v);
      const frame = firstFrame(v);
      await v.play();
      await withTimeout(frame, 800);
      clearUnder();
      return true;
    } catch (e) {
      console.error('Lecture impossible :', v.src, e);
      return false;
    }
  };

  // Cooking/preloading video
  const prime = async (v) => {
    try {
      await withTimeout(v.play(), 1000);
      v.pause();
      if (v.currentTime > 0.01) {
        await withTimeout(new Promise(r => {
          v.addEventListener('seeked', r, { once: true });
          v.currentTime = 0;
        }), 500);
      }
    } catch (e) {}
  };

  function reset() {
    root.classList.remove('active');
    html.classList.remove('t-pending');
    videos.forEach(v => v.pause());
    show(null);
    loop.loop = true;
    busy = false;
  }

  // NEW PAGE
  async function arrive(force) {
    if (!force && !sessionStorage.getItem(KEY)) return;
    sessionStorage.removeItem(KEY);

    setTimeout(() => html.classList.remove('t-pending'), 8000); // sécurité

    // Waiting (forced)
    await whenReady(loop, 3000);

    root.classList.add('active');
    loop.loop = true;

    try {
      // Loop start
      const started = await withTimeout(play(loop), 4000);
      if (!started) return;

      requestAnimationFrame(() =>
        requestAnimationFrame(() => html.classList.remove('t-pending'))
      );

      // Wait until page is fully loaded
      if (document.readyState !== 'complete') {
        await withTimeout(
          new Promise(r => addEventListener('load', r, { once: true })),
          5000
        );
      }
      try { await withTimeout(document.fonts.ready, 2000); } catch (e) {}

      // Cooking/preloading outro
      await prime(outro);

      // End loop
      const loopDone = ended(loop);
      loop.loop = false;
      await withTimeout(loopDone, maxWait(loop));

      // Start outro
      const outroDone = ended(outro);
      const outroStarted = await withTimeout(play(outro), 2500);
      if (outroStarted) await withTimeout(outroDone, maxWait(outro));
    } catch (e) {
      console.error(e);
    } finally {
      reset();
    }
  }

  // FREE PAGE
  async function leave(url) {
    busy = true;
    root.classList.add('active');

    try {
      const introDone = ended(intro);
      const ok = await withTimeout(play(intro), 2500);

      if (ok) {
        await withTimeout(introDone, maxWait(intro));
        sessionStorage.setItem(KEY, '1');
      } else {
        reset();
      }
    } catch (e) {
      console.error(e);
      reset();
    }

    location.href = url;
  }

  // Find URL
  function getUrl(el) {
    const oc = el.closest('[onclick]');
    if (oc) {
      const m = oc.getAttribute('onclick').match(
        /location(?:\.href)?\s*=\s*['"]([^'"]+)['"]|location\.(?:assign|replace)\(\s*['"]([^'"]+)['"]/
      );
      if (m) return m[1] || m[2];
    }
    const d = el.closest('[data-href]');
    if (d) return d.dataset.href;

    const a = el.closest('a[href]');
    if (a && !(a.target && a.target !== '_self') && !a.hasAttribute('download')) {
      return a.getAttribute('href');
    }
    return null;
  }

  document.addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const raw = getUrl(e.target);
    if (!raw) return;

    const url = new URL(raw, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return;

    if (busy || !isReady(intro)) return;

    e.preventDefault();
    e.stopImmediatePropagation();
    leave(url.href);
  }, true);

  // Bouton précédent/suivant : page restaurée depuis le cache
  addEventListener('pageshow', (e) => {
    if (e.persisted) {
      sessionStorage.removeItem(KEY);
      busy = false;
      arrive(true);
    }
  });

  window.transitionTo = (url) => {
    const target = new URL(url, location.href).href;
    if (busy || !isReady(intro)) { location.href = target; return; }
    leave(target);
  };

  arrive();
})();