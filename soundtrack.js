// Use a separate media request. Starting the game never waits for audio.
export function soundtrack() {
  const music = new Audio();
  music.preload = 'none';
  music.loop = true;
  music.volume = 0.34;
  music.src = 'sunset-loop.mp3';
  return (playing, restart = false) => {
    if (restart && music.readyState) music.currentTime = 0;
    if (!playing) music.pause();
    else music.play().catch(() => {}); // A blocked audio request must not stop the run.
  };
}
