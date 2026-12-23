/** Records the microphone. The sound never leaves this device. */
export async function startRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 });
  const parts: Blob[] = [];
  recorder.ondataavailable = (e) => parts.push(e.data);
  const release = () => stream.getTracks().forEach((track) => track.stop());
  // Listen from the start: unplugging the microphone also ends the recording.
  const ended = new Promise<Blob>((done) => {
    recorder.onstop = () => {
      release();
      done(new Blob(parts, { type: recorder.mimeType }));
    };
  });
  recorder.start(1000);

  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
    return ended;
  };
  return { stop, cancel: () => void stop() };
}

export type Recording = Awaited<ReturnType<typeof startRecording>>;
