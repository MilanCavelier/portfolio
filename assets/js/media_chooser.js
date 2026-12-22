const FAMILY = navigator.vendor.startsWith('Apple') ? 'safari' : 'others';

function loadMedias(racine = document) {
  racine.querySelectorAll('source[data-browser]').forEach(source => {
    // Wrong browser : "disable" source link
    if (source.dataset.browser !== FAMILY) return source.remove();

    // Right browser : "activate" source link, other attributes stay unchanged
    const attribut = source.parentElement.tagName === 'PICTURE' ? 'srcset' : 'src';
    if (source.dataset.src) source.setAttribute(attribut, source.dataset.src);
  });

  racine.querySelectorAll('video').forEach(video => video.load());
}

loadMedias();