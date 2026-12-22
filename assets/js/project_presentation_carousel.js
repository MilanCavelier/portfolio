const lightbox = document.querySelector('.lightbox');
const lightboxImg = lightbox.querySelector('img');

// Lightbox creation
let lightboxVideo = lightbox.querySelector('video');
if (!lightboxVideo) {
  lightboxVideo = document.createElement('video');
  lightbox.appendChild(lightboxVideo);
}
lightboxVideo.muted = true;
lightboxVideo.loop = true;
lightboxVideo.playsInline = true;
lightboxVideo.controls = false;

// Show img/video in lightbox
function showLightboxMedia(type) {
  lightboxImg.style.display = type === 'img' ? 'block' : 'none';
  lightboxVideo.style.display = type === 'video' ? 'block' : 'none';
}

function openLightbox(media) {
  if (media.tagName === 'VIDEO') {
    const time = media.currentTime;
    showLightboxMedia('video');
    lightboxVideo.onloadedmetadata = () => {
      lightboxVideo.currentTime = time;
      lightboxVideo.play().catch(() => {});
    };
    lightboxVideo.src = media.currentSrc; // webm or mp4, other or safari
  } else {
    showLightboxMedia('img');
    lightboxImg.src = media.currentSrc || media.src;
    lightboxImg.alt = media.alt;
  }
  lightbox.showModal();
}

// Closing lightbox
lightbox.addEventListener('click', () => lightbox.close());

lightbox.addEventListener('close', () => {
  lightboxVideo.onloadedmetadata = null;
  lightboxVideo.pause();
  lightboxVideo.removeAttribute('src');
  lightboxVideo.load();
});

// Carousel
document.querySelectorAll('.project_presentation_carousel').forEach((carrousel) => {
  let dragging = false;
  let moved = false;
  let startX = 0;
  let startScroll = 0;

  function endDrag() {
    if (!dragging) return;
    dragging = false;

    let target = 0;
    let best = Infinity;
    [...carrousel.children].forEach((item) => {
      const pos = item.offsetLeft - carrousel.offsetLeft;
      const dist = Math.abs(pos - carrousel.scrollLeft);
      if (dist < best) { best = dist; target = pos; }
    });

    carrousel.classList.remove('is-dragging');
    carrousel.scrollTo({ left: target, behavior: 'smooth' });
  }

  carrousel.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    dragging = true;
    moved = false;
    startX = e.clientX;
    startScroll = carrousel.scrollLeft;
    carrousel.classList.add('is-dragging');
  });

  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    if (e.buttons === 0) { endDrag(); return; }
    if (Math.abs(e.clientX - startX) > 5) moved = true;
    carrousel.scrollLeft = startScroll - (e.clientX - startX);
  });

  window.addEventListener('mouseup', endDrag);

  carrousel.addEventListener('click', (e) => {
    if (moved) return;
    const media = e.target.closest('img, video');
    if (!media) return;
    openLightbox(media);
  });
});