export function turnSound() {
  let context, buffer

  function unlock() {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return
    try {
      if (!context) {
        context = new AudioContext()
        buffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.035), context.sampleRate)
        const samples = buffer.getChannelData(0)
        for (let i = 0; i < samples.length; i++) {
          const time = i / context.sampleRate
          const click = Math.random() * 2 - 1
          samples[i] = (click * 0.65 + Math.sin(time * 2 * Math.PI * 340) * 0.35)
            * Math.min(1, time * 1800) * Math.exp(-time * 155)
        }
      }
      if (context.state !== 'running') context.resume().catch(() => {})
    } catch {
      // Audio availability varies by browser and input device.
    }
  }

  function play(volume) {
    if (context?.state !== 'running' || !buffer) return
    const source = context.createBufferSource()
    const gain = context.createGain()
    source.buffer = buffer
    gain.gain.value = volume
    source.connect(gain).connect(context.destination)
    source.start()
  }

  return {
    unlock,
    play,
    dispose: () => context?.close().catch(() => {}),
  }
}
