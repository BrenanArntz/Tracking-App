const sampleRate = 16000;

export async function recordVoiceLocally(onInterrupt) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const chunks = [];
  let recorder;
  let interrupted = false;
  const tracks = stream.getTracks();
  const stopTracks = () => {
    for (const track of tracks) {
      track.removeEventListener('ended', interrupt);
      track.stop();
    }
  };
  function interrupt() {
    interrupted = true;
    onInterrupt();
  }
  try {
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = ({ data }) => {
      if (data.size) chunks.push(data);
    };
    recorder.onerror = interrupt;
    recorder.onstop = interrupt;
    for (const track of tracks) track.addEventListener('ended', interrupt);
    recorder.start();
  } catch (error) {
    stopTracks();
    throw error;
  }

  let worker;
  let cancelled = false;
  let rejectPending;
  function cancel() {
    cancelled = true;
    rejectPending?.(new DOMException('Recording cancelled', 'AbortError'));
    worker?.terminate();
    recorder.ondataavailable = recorder.onstop = recorder.onerror = null;
    if (recorder.state !== 'inactive') recorder.stop();
    stopTracks();
    chunks.length = 0;
  }

  async function transcribe() {
    try {
      if (interrupted || cancelled || recorder.state !== 'recording') throw new Error('Recording ended');
      const audio = await new Promise((resolve, reject) => {
        rejectPending = reject;
        recorder.onstop = () => {
          stopTracks();
          resolve(new Blob(chunks, { type: recorder.mimeType }));
          chunks.length = 0;
        };
        recorder.stop();
      });
      const context = new OfflineAudioContext(1, 1, sampleRate);
      const decoded = await context.decodeAudioData(await audio.arrayBuffer());
      if (cancelled) throw new DOMException('Recording cancelled', 'AbortError');
      const mono = new Float32Array(decoded.length);
      for (let channel = 0; channel < decoded.numberOfChannels; channel += 1) {
        const samples = decoded.getChannelData(channel);
        for (let index = 0; index < mono.length; index += 1) {
          mono[index] += samples[index] / decoded.numberOfChannels;
        }
      }
      worker = new Worker('/voice-transcription-worker.js', { type: 'module' });
      return await new Promise((resolve, reject) => {
        rejectPending = reject;
        worker.onmessage = ({ data }) => data.error ? reject(new Error(data.error)) : resolve(data.text);
        worker.onerror = reject;
        worker.postMessage(mono, [mono.buffer]);
      });
    } finally {
      rejectPending = null;
      cancel();
    }
  }

  return { cancel, transcribe, stream };
}
