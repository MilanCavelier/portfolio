const timeline     = document.querySelector('.thumbnail_timeline_controller');
const progressFill = timeline.querySelector('div');

let isScrubbing = false;
let wasPlaying  = false;

// Update loop
function updateProgress() {
    if (!isScrubbing && isFinite(video.duration) && video.duration > 0) {
        progressFill.style.width = (video.currentTime / video.duration * 100) + '%';
    }
    requestAnimationFrame(updateProgress);
}
requestAnimationFrame(updateProgress);

function seekFromPointer(e) {
    if (!isFinite(video.duration) || video.duration <= 0) return;
    const rect  = timeline.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));

    progressFill.style.width = (ratio * 100) + '%';
    video.currentTime = ratio * video.duration;
}

timeline.addEventListener('pointerdown', (e) => {
    isScrubbing = true;
    wasPlaying  = !video.paused;
    video.pause();
    timeline.setPointerCapture(e.pointerId);
    seekFromPointer(e);
});

timeline.addEventListener('pointermove', (e) => {
    if (isScrubbing) seekFromPointer(e);
});

function endScrub(e) {
    if (!isScrubbing) return;
    isScrubbing = false;
    if (timeline.hasPointerCapture(e.pointerId)) timeline.releasePointerCapture(e.pointerId);
    if (wasPlaying) video.play();
}
timeline.addEventListener('pointerup', endScrub);
timeline.addEventListener('pointercancel', endScrub);