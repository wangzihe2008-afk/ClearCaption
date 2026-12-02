// Streaming box-filter resampler. Retains fractional input across worklet blocks.
export class PCMEncoder {
  constructor(sampleRate, size = 1600) {
    this.ratio = sampleRate / 16000;
    this.size = size;
    this.reset();
  }
  reset() { this.weight = 0; this.sum = 0; this.bytes = new Uint8Array(this.size * 2); this.offset = 0; }
  push(samples, emit) {
    for (const value of samples) {
      let remaining = 1;
      while (remaining > 1e-8) {
        const used = Math.min(remaining, this.ratio - this.weight);
        this.sum += value * used; this.weight += used; remaining -= used;
        if (this.weight + 1e-8 >= this.ratio) {
          const sample = Math.max(-1, Math.min(1, this.sum / this.ratio));
          const pcm = Math.round(sample * (sample < 0 ? 32768 : 32767));
          this.bytes[this.offset++] = pcm & 255;
          this.bytes[this.offset++] = (pcm >> 8) & 255;
          this.weight = 0; this.sum = 0;
          if (this.offset === this.bytes.length) { emit(this.bytes); this.bytes = new Uint8Array(this.size * 2); this.offset = 0; }
        }
      }
    }
  }
  flush(emit) {
    if (this.offset) emit(this.bytes.slice(0, this.offset));
    this.reset();
  }
}
