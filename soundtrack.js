// Fetch in parallel with the menu. A trusted Play gesture unlocks the
// same audio context used by the runner's effects. Never gate a frame on audio.
export function soundtrack(context, status) {
  const url = 'adrenaline.mp3';
  const gain = .74;
  const bytes = location.protocol === 'file:' ? null :
    fetch(url, {priority: 'low'}).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  let decoded, source, media, volume, started = 0, offset = 0, revision = 0;

  function stop() {
    if (source) {
      offset = (context().currentTime - started) % source.buffer.duration;
      source.stop();
      source.disconnect();
      source = null;
    }
    if (media) media.pause();
  }

  async function stream(restart) {
    if (!media) {
      media = new Audio(url);
      media.loop = true;
      media.volume = gain;
    }
    if (media.error) media.load();
    if (restart && media.readyState) media.currentTime = 0;
    await media.play();
  }

  return async function music(playing, restart = false) {
    const id = ++revision;
    stop();
    if (restart) offset = 0;
    if (!playing) return status('idle');
    status('loading');
    const ctx = context();
    try {
      if (ctx && bytes && !media) {
        if (ctx.state !== 'running') await ctx.resume();
        decoded ??= bytes.then(data => data && ctx.decodeAudioData(data)).catch(() => null);
        const buffer = await decoded;
        if (id !== revision) return;
        if (buffer) {
          if (!volume) {
            volume = ctx.createGain();
            volume.gain.value = gain;
            volume.connect(ctx.destination);
          }
          source = ctx.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          source.connect(volume);
          started = ctx.currentTime - offset;
          source.start(0, offset);
          return status('playing');
        }
      }
      await stream(restart);
      if (id === revision) status('playing');
    } catch {
      if (id === revision) status('retry');
    }
  };
}
