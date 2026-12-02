import { SessionClock } from './session-clock.js';
const LIVE_URL = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained';
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

export class SpeechSession {
  constructor({ api, language, onPartial, onFinal, onError }) {
    Object.assign(this, { api, language, onPartial, onFinal, onError });
    this.stopped = false; this.paused = false; this.finishing = false;
    this.unflushed = false; this.reconnecting = false; this.hasAudio = false;
    this.lastAudio = 0; this.lastFinal = 0; this.partial = '';
    this.partialTime = null;
    this.messageQueue = Promise.resolve();
  }
  async start() {
    try {
      // Resume in the user's start-click handler, before asynchronous API calls.
      this.context = new AudioContext({ sampleRate: 16000 });
      await this.context.resume();
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true }, video: false,
      });
      if (this.stopped) { this.stop(); throw new Error('CONNECTION_FAILED'); }
      await this.context.audioWorklet.addModule(new URL('./audio-worklet.js', import.meta.url));
      if (this.stopped) throw new Error('CONNECTION_FAILED');
      this.node = new AudioWorkletNode(this.context, 'cc-microphone');
      this.node.port.onmessage = ({ data }) => {
        if (data.flushed) { this.resolveFlush?.(); return; }
        if (data.audio) this.sendAudio(new Uint8Array(data.audio));
      };
      await this.connect();
      if (this.stopped) throw new Error('CONNECTION_FAILED');
      this.clock = new SessionClock({ paused: this.paused });
      this.source = this.context.createMediaStreamSource(this.stream);
      this.mute = this.context.createGain(); this.mute.gain.value = 0;
      this.source.connect(this.node); this.node.connect(this.mute); this.mute.connect(this.context.destination);
    } catch (error) {
      this.stop();
      throw new Error(error.name === 'NotAllowedError' ? 'MICROPHONE_DENIED' : error.name === 'NotFoundError' ? 'NO_MICROPHONE' : error.message || 'CONNECTION_FAILED');
    }
  }
  async connect() {
    const token = await this.api('/api/realtime/token', { method: 'POST', body: { language: this.language } });
    if (this.stopped || this.finishing) throw new Error('CONNECTION_FAILED');
    if (token.provider !== 'gemini' || !token.value?.startsWith('auth_tokens/')) throw new Error('PROVIDER_ERROR');
    const ws = new WebSocket(`${LIVE_URL}?access_token=${encodeURIComponent(token.value)}`);
    this.ws = ws;
    let ready = false;
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => { reject(new Error('CONNECTION_FAILED')); ws.close(); }, 20000);
      this.cancelConnect = () => { clearTimeout(timer); reject(new Error('CONNECTION_FAILED')); };
      ws.onopen = () => ws.send(JSON.stringify({ setup: token.setup }));
      ws.onmessage = event => {
        // Binary frames and Blob.text() are asynchronous; process them in order.
        this.messageQueue = this.messageQueue.then(async () => {
          if (this.ws !== ws || this.stopped) return;
          const raw = typeof event.data === 'string' ? event.data : event.data instanceof ArrayBuffer ? new TextDecoder().decode(event.data) : await event.data.text();
          const data = JSON.parse(raw);
          if (data.error) throw new Error(data.error.code === 429 ? 'PROVIDER_BUSY' : 'PROVIDER_ERROR');
          if (data.setupComplete) { ready = true; clearTimeout(timer); this.cancelConnect = null; resolve(); }
          this.message(data);
        }).catch(error => {
          if (!ready) { clearTimeout(timer); reject(error); }
          else this.fail(error.message === 'PROVIDER_BUSY' ? error.message : 'PROVIDER_ERROR');
        });
      };
      ws.onerror = () => { if (!ready) { clearTimeout(timer); reject(new Error('CONNECTION_FAILED')); } };
      ws.onclose = event => {
        clearTimeout(timer);
        if (!ready) { reject(new Error('CONNECTION_FAILED')); return; }
        if (this.ws !== ws || this.stopped || this.finishing) return;
        if ([1007, 1008].includes(event.code)) this.fail('PROVIDER_ERROR');
        else this.reconnect();
      };
    });
  }
  message(data) {
    const content = data.serverContent;
    if (content?.interimInputTranscription) {
      this.partial = content.interimInputTranscription.text || '';
      if (this.partialTime === null) this.partialTime = this.clock?.elapsed() ?? 0;
      this.onPartial(this.partial);
    }
    if (content?.inputTranscription) {
      const text = content.inputTranscription.text?.trim();
      if (text) this.onFinal({ id: crypto.randomUUID(), text, time: this.partialTime ?? this.clock?.elapsed() ?? 0, translations: {} });
      this.partial = ''; this.partialTime = null; this.lastFinal = Date.now(); this.hasAudio = false;
      this.onPartial('');
    }
    if (content?.turnComplete) { this.turnComplete = true; this.hasAudio = false; }
    if (data.goAway && !this.finishing) this.reconnect();
  }
  sendAudio(bytes) {
    if (this.stopped || this.reconnecting || this.ws?.readyState !== 1) return;
    if (this.ws.bufferedAmount > 256000) { this.fail('CONNECTION_FAILED'); return; }
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    this.ws.send(JSON.stringify({ realtimeInput: { audio: { data: btoa(binary), mimeType: 'audio/pcm;rate=16000' } } }));
    // Silent PCM continues to drive server VAD, but should not count as an
    // unfinished utterance every time the user ends a quiet session.
    const pcm = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let audible = false;
    for (let i = 0; i + 1 < bytes.length; i += 2) if (Math.abs(pcm.getInt16(i, true)) > 256) { audible = true; break; }
    if (audible) { this.turnComplete = false; this.hasAudio = true; this.lastAudio = Date.now(); }
  }
  async reconnect() {
    if (this.stopped || this.finishing || this.reconnecting) return;
    this.reconnecting = true;
    const previous = this.ws; this.ws = null; previous?.close();
    // Preserve the loss indicator instead of presenting interim text as final.
    if (this.partial || this.hasAudio) this.unflushed = true;
    this.partial = ''; this.partialTime = null; this.onPartial('');
    try {
      await wait(500);
      if (this.stopped || this.finishing) return;
      await this.connect();
    } catch (error) { if (!this.stopped && !this.finishing) this.fail(error.message || 'CONNECTION_FAILED'); }
    finally { this.reconnecting = false; }
  }
  pause(paused) {
    this.clock?.setPaused(paused);
    this.paused = paused;
    this.stream?.getAudioTracks().forEach(track => { track.enabled = !paused; });
    this.node?.port.postMessage({ paused });
    if (paused) this.flushAudio();
  }
  async flushAudio() {
    if (this.node && this.context?.state === 'running') {
      await new Promise(resolve => {
        const timer = setTimeout(resolve, 500);
        this.resolveFlush = () => { clearTimeout(timer); this.resolveFlush = null; resolve(); };
        this.node.port.postMessage({ flush: true });
      });
    }
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ realtimeInput: { audioStreamEnd: true } }));
  }
  async finish() {
    this.clock?.setPaused(true);
    this.finishing = true;
    this.stream?.getAudioTracks().forEach(track => { track.enabled = false; });
    this.node?.port.postMessage({ paused: true });
    await this.flushAudio();
    const deadline = Date.now() + 6000;
    while (!this.stopped && Date.now() < deadline && (this.partial || (this.hasAudio && !this.turnComplete))) {
      // Transcription-only sessions may not emit turnComplete; allow a quiet tail after a final.
      if (!this.partial && this.lastFinal >= this.lastAudio && Date.now() - this.lastFinal > 1000) break;
      await wait(100);
    }
    const unflushed = this.unflushed || !!this.partial || (this.hasAudio && !this.turnComplete && this.lastFinal < this.lastAudio);
    this.stop();
    return { unflushed };
  }
  fail(code) { if (this.stopped) return; this.unflushed ||= !!this.partial || this.hasAudio; this.stop(); this.onError(code); }
  stop() {
    this.clock?.setPaused(true);
    this.stopped = true;
    this.cancelConnect?.(); this.cancelConnect = null;
    this.resolveFlush?.();
    this.stream?.getTracks().forEach(track => track.stop());
    this.source?.disconnect(); this.node?.disconnect(); this.mute?.disconnect();
    if (this.node) this.node.port.onmessage = null;
    this.ws?.close();
    if (this.context?.state !== 'closed') this.context?.close().catch(() => {});
  }
}
