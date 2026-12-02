import { PCMEncoder } from './pcm.js';

class MicrophoneProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.encoder = new PCMEncoder(sampleRate);
    this.paused = false;
    this.emit = bytes => this.port.postMessage({ audio: bytes.buffer }, [bytes.buffer]);
    this.port.onmessage = ({ data }) => {
      if ('paused' in data) {
        this.paused = data.paused;
        if (this.paused) this.encoder.flush(this.emit);
        else this.encoder.reset();
      }
      if (data.flush) { this.encoder.flush(this.emit); this.port.postMessage({ flushed: true }); }
    };
  }
  process(inputs) {
    if (!this.paused && inputs[0]?.[0]) this.encoder.push(inputs[0][0], this.emit);
    return true;
  }
}
registerProcessor('cc-microphone', MicrophoneProcessor);
