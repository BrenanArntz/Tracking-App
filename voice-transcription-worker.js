self.onmessage = async ({ data: audio }) => {
  try {
    const { env, pipeline } = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
    // A single WASM thread avoids requiring cross-origin isolation on the preview.
    env.backends.onnx.wasm.numThreads = 1;
    env.allowLocalModels = false;
    const transcriber = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', {
      device: 'wasm',
      dtype: 'q8',
    });
    const result = await transcriber(audio, { chunk_length_s: 25, stride_length_s: 4 });
    self.postMessage({ text: result.text });
  } catch {
    self.postMessage({ error: 'On-device transcription could not finish' });
  }
};
