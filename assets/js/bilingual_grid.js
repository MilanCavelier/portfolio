const sliders = document.querySelectorAll('.bilingual_grid');
const desktop = window.matchMedia('(min-width: 1000px)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const AUTO_DELAY = 6000;
const AUTO_DURATION = 1800;

let active = null;
let timer;

const isAuto = (s) => desktop.matches && s.classList.contains('bilingual_grid_auto');

const progress = (el) => el.scrollLeft / (el.scrollWidth - el.clientWidth || 1);

const scrollToProgress = (el, p) =>
    el.scrollTo({ left: p * (el.scrollWidth - el.clientWidth), behavior: 'instant' });


// Sync for bilingual_grid's Sliders

function release() {
    sliders.forEach((s) => s.classList.remove('is-following'));
}

sliders.forEach((slider) => {
    const take = () => {
        active = slider;
        slider.classList.remove('is-following');
    };
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach((type) =>
        slider.addEventListener(type, take, { passive: true }));

    slider.addEventListener('scroll', () => {
        if (slider !== active || isAuto(slider)) return;

        const p = progress(slider);
        sliders.forEach((other) => {
            if (other === slider || isAuto(other)) return;
            other.classList.add('is-following');
            scrollToProgress(other, p);
        });

        clearTimeout(timer);
        timer = setTimeout(release, 150);
    }, { passive: true });
});


// Bilingual Slider's Dragging for PC

sliders.forEach((slider) => {
    let dragging = false;
    let startX = 0;
    let startScroll = 0;

    slider.addEventListener('pointerdown', (e) => {
        if (isAuto(slider)) return;
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        dragging = true;
        startX = e.clientX;
        startScroll = slider.scrollLeft;
        slider.classList.add('is-dragging');
        slider.setPointerCapture(e.pointerId);
    });

    slider.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        slider.scrollLeft = startScroll - (e.clientX - startX);
    });

    const endDrag = () => {
        if (!dragging) return;
        dragging = false;

        const left = slider.getBoundingClientRect().left;
        let target = 0;
        let best = Infinity;
        [...slider.children].forEach((slide) => {
            const pos = slide.getBoundingClientRect().left - left + slider.scrollLeft;
            const dist = Math.abs(pos - slider.scrollLeft);
            if (dist < best) { best = dist; target = pos; }
        });

        slider.classList.remove('is-dragging');
        slider.scrollTo({ left: target, behavior: 'smooth' });
    };

    slider.addEventListener('pointerup', endDrag);
    slider.addEventListener('pointercancel', endDrag);
});


// Automatic mode (desktop only)

document.querySelectorAll('.bilingual_grid_auto').forEach((slider) => {
    let index = 0;
    let interval = null;

    const delay = Number(slider.dataset.delay) || AUTO_DELAY;
    let frame;

    const show = (duration = 0) => {
        cancelAnimationFrame(frame);
        const slides = slider.children;
        const from = slider.scrollLeft;
        const to = slides[index].offsetLeft - slides[0].offsetLeft;
        const move = (left) => slider.scrollTo({ left, behavior: 'instant' });

        if (!duration) return move(to);

        const start = performance.now();
        const step = (now) => {
            const t = Math.min(Math.max((now - start) / duration, 0), 1);
            const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
            move(from + (to - from) * eased);
            if (t < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
    };

    const update = () => {
        clearInterval(interval);
        cancelAnimationFrame(frame);
        index = 0;

        if (desktop.matches) {
            slider.classList.remove('is-following', 'is-dragging');
            show();
            interval = setInterval(() => {
                index = (index + 1) % slider.children.length;
                show(reducedMotion.matches ? 0 : AUTO_DURATION);
            }, delay);
        } else {
            const reference = [...sliders].find((s) => !s.classList.contains('bilingual_grid_auto'));
            scrollToProgress(slider, reference ? progress(reference) : 0);
        }
    };

    desktop.addEventListener('change', update);

    new ResizeObserver(() => {
        if (desktop.matches) show();
    }).observe(slider);

    update();
});