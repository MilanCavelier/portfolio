const video  = document.querySelector('.thumbnail_video');
const slider = document.querySelector('.thumbnail_audio_controller .controller');
const fill   = slider.querySelector('div');

function setVolumeFromPointer(e) {
    const rect = slider.getBoundingClientRect();
    // 0 to 1
    const ratio = Math.min(1, Math.max(0, (rect.bottom - e.clientY) / rect.height));

    fill.style.height = (ratio * 100) + '%';
    video.volume = ratio;
    video.muted = ratio === 0;
}

slider.addEventListener('pointerdown', (e) => {
    slider.setPointerCapture(e.pointerId); // keep tracking mouse
    setVolumeFromPointer(e);
});

slider.addEventListener('pointermove', (e) => {
    if (slider.hasPointerCapture(e.pointerId)) setVolumeFromPointer(e);
});

// Inital slider position
fill.style.height = (video.muted ? 0 : video.volume * 100) + '%';

// If audio volume is unchangeable, hide
video.volume = 0.5;
if (video.volume !== 0.5) document.querySelector('.thumbnail_audio_controller').style.display = 'none';