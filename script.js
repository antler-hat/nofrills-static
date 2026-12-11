'use strict';

const carousel = document.querySelector('.slider');
const player = document.querySelector('#video-player');
const videoButtons = [...document.querySelectorAll('[data-video]')];
const status = document.querySelector('#video-status');
let currentVideo = 0;

function showVideo(index) {
  const next = (index + videoButtons.length) % videoButtons.length;
  if (next === currentVideo) return;
  videoButtons[currentVideo].setAttribute('aria-pressed', 'false');
  const button = videoButtons[next];
  button.setAttribute('aria-pressed', 'true');
  // Keep the original provider URLs; direct YouTube embeds fail for some of these videos.
  player.src = button.dataset.embed;
  player.title = button.dataset.title;
  status.textContent = `Video ${next + 1} of ${videoButtons.length}`;
  currentVideo = next;
}

videoButtons.forEach((button, index) => button.addEventListener('click', () => showVideo(index)));
document.querySelector('#previous-video').addEventListener('click', () => showVideo(currentVideo - 1));
document.querySelector('#next-video').addEventListener('click', () => showVideo(currentVideo + 1));
carousel.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showVideo(currentVideo + (event.key === 'ArrowLeft' ? -1 : 1));
});
document.querySelector('.video-controls').hidden = false;
