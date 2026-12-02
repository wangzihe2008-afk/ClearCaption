import test from 'node:test';
import assert from 'node:assert/strict';
import { PCMEncoder } from '../web/app/pcm.js';
import { SpeechSession } from '../web/app/speech.js';
import { SessionClock } from '../web/app/session-clock.js';

test('PCM resampling preserves length, little-endian clipping and data across irregular worklet blocks', () => {
  for (const rate of [16000, 44100, 48000]) {
    const encoder = new PCMEncoder(rate);
    const chunks = [];
    const input = new Float32Array(rate).fill(0.5);
    for (let i = 0; i < input.length; i += 128) encoder.push(input.subarray(i, i + 128), x => chunks.push(x));
    encoder.flush(x => chunks.push(x));
    assert.equal(chunks.reduce((sum, bytes) => sum + bytes.length, 0), 32000, String(rate));
    assert.equal(new DataView(chunks[0].buffer).getInt16(0, true), 16384);
  }
  const encoder = new PCMEncoder(16000, 2);
  let bytes;
  encoder.push(new Float32Array([-2, 2]), data => { bytes = data; });
  assert.equal(new DataView(bytes.buffer).getInt16(0, true), -32768);
  assert.equal(new DataView(bytes.buffer).getInt16(2, true), 32767);
});

function fakeBrowser(t, { rejectMic = false, setupError = false } = {}) {
  const tracks = [{ enabled: true, stopped: false, stop() { this.stopped = true; } }];
  const sockets = [];
  const contexts = [];
  const setGlobal = (name, value) => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => previous ? Object.defineProperty(globalThis, name, previous) : delete globalThis[name]);
  };
  setGlobal('navigator', { mediaDevices: { getUserMedia: async () => {
    if (rejectMic) throw Object.assign(new Error('permission'), { name: 'NotAllowedError' });
    return { getTracks: () => tracks, getAudioTracks: () => tracks };
  } } });
  const node = () => ({ connect() {}, disconnect() {}, gain: { value: 1 } });
  setGlobal('AudioContext', class {
    constructor() { this.state = 'suspended'; this.audioWorklet = { addModule: async () => {} }; contexts.push(this); }
    async resume() { this.state = 'running'; }
    async close() { this.state = 'closed'; }
    createMediaStreamSource() { return node(); }
    createGain() { return node(); }
  });
  setGlobal('AudioWorkletNode', class {
    constructor() { this.port = { postMessage: data => { if (data.flush) queueMicrotask(() => this.port.onmessage?.({ data: { flushed: true } })); } }; }
    connect() {} disconnect() {}
  });
  setGlobal('WebSocket', class {
    constructor(url) { this.url = url; this.sent = []; this.readyState = 1; this.bufferedAmount = 0; sockets.push(this); queueMicrotask(() => this.onopen?.()); }
    send(raw) {
      const data = JSON.parse(raw); this.sent.push(data);
      if (data.setup) queueMicrotask(() => this.onmessage({ data: JSON.stringify(setupError ? { error: { code: 403, message: 'private provider detail' } } : { setupComplete: {} }) }));
      if (data.realtimeInput?.audioStreamEnd) queueMicrotask(() => this.onmessage({ data: JSON.stringify({ serverContent: { turnComplete: true } }) }));
    }
    close() { this.readyState = 3; queueMicrotask(() => this.onclose?.({ code: 1000 })); }
  });
  let requests = 0;
  const finals = [], partials = [], errors = [];
  const speech = new SpeechSession({ language: 'auto', api: async () => {
    requests++; return { provider: 'gemini', value: 'auth_tokens/temporary', setup: { model: 'models/test', inputAudioTranscription: {} } };
  }, onFinal: value => finals.push(value), onPartial: value => partials.push(value), onError: code => errors.push(code) });
  t.after(() => speech.stop());
  return { speech, finals, partials, errors, tracks, contexts, sockets, requests: () => requests };
}

test('speech waits for setup, streams PCM with ephemeral authentication and commits only finalized input', async t => {
  const { speech, sockets, finals, partials, tracks, contexts } = fakeBrowser(t);
  await speech.start();
  assert.ok(sockets[0].url.includes('BidiGenerateContentConstrained?'));
  assert.ok(sockets[0].url.includes('access_token=auth_tokens%2Ftemporary'));
  speech.sendAudio(new Uint8Array([0, 0, 255, 127]));
  assert.deepEqual(sockets[0].sent[1], { realtimeInput: { audio: { data: 'AAD/fw==', mimeType: 'audio/pcm;rate=16000' } } });
  sockets[0].onmessage({ data: new Blob([JSON.stringify({ serverContent: { interimInputTranscription: { text: 'Hello' } } })]) });
  sockets[0].onmessage({ data: JSON.stringify({ serverContent: { inputTranscription: { text: 'Hello world.' }, outputTranscription: { text: 'Do not transcribe the model.' } } }) });
  await speech.messageQueue;
  assert.equal(partials[0], 'Hello');
  assert.deepEqual(finals.map(e => e.text), ['Hello world.']);
  speech.pause(true); assert.equal(tracks[0].enabled, false);
  await new Promise(resolve => setTimeout(resolve, 0));
  speech.pause(false); assert.equal(tracks[0].enabled, true);
  assert.deepEqual(await speech.finish(), { unflushed: false });
  assert.equal(tracks[0].stopped, true);
  assert.equal(contexts[0].state, 'closed');
});

test('transcript timestamps exclude paused time and preserve an utterance beginning at zero', async t => {
  const {speech,finals}=fakeBrowser(t);
  await speech.start();
  let time=0;speech.clock=new SessionClock({now:()=>time});
  speech.message({serverContent:{interimInputTranscription:{text:'First'}}});
  time=500;speech.message({serverContent:{inputTranscription:{text:'First words.'}}});
  speech.pause(true);time=30500;
  speech.message({serverContent:{inputTranscription:{text:'Final audio before pause.'}}});
  speech.pause(false);time=32500;
  speech.message({serverContent:{inputTranscription:{text:'After resuming.'}}});
  assert.deepEqual(finals.map(entry=>entry.time),[0,500,2500]);
  speech.stop();time+=20000;assert.equal(speech.clock.elapsed(),2500);
});

test('microphone denial and Gemini setup rejection release resources with useful errors', async t => {
  await t.test('microphone', async t => {
    const { speech, contexts, requests } = fakeBrowser(t, { rejectMic: true });
    await assert.rejects(speech.start(), { message: 'MICROPHONE_DENIED' });
    assert.equal(contexts[0].state, 'closed'); assert.equal(requests(), 0);
  });
  await t.test('setup', async t => {
    const { speech, tracks, contexts } = fakeBrowser(t, { setupError: true });
    await assert.rejects(speech.start(), { message: 'PROVIDER_ERROR' });
    assert.equal(tracks[0].stopped, true); assert.equal(contexts[0].state, 'closed');
  });
});

test('goAway obtains a fresh token, preserves finalized captions and reports connection-gap loss', async t => {
  const { speech, sockets, requests, finals } = fakeBrowser(t);
  await speech.start();
  speech.message({ serverContent: { inputTranscription: { text: 'Before reconnect.' } } });
  speech.message({ serverContent: { interimInputTranscription: { text: 'not yet final' } } });
  speech.message({ goAway: { timeLeft: '10s' } });
  await new Promise(resolve => setTimeout(resolve, 650));
  assert.equal(requests(), 2); assert.equal(sockets.length, 2);
  assert.equal(speech.reconnecting, false);
  speech.message({ serverContent: { inputTranscription: { text: 'After reconnect.' }, turnComplete: true } });
  assert.deepEqual(finals.map(e => e.text), ['Before reconnect.', 'After reconnect.']);
  assert.deepEqual(await speech.finish(), { unflushed: true });
});

test('backpressure stops microphone and reports an error instead of accumulating unbounded audio', async t => {
  const { speech, sockets, tracks, errors } = fakeBrowser(t);
  await speech.start(); sockets[0].bufferedAmount = 300000;
  speech.sendAudio(new Uint8Array(3200));
  assert.equal(tracks[0].stopped, true); assert.deepEqual(errors, ['CONNECTION_FAILED']);
});
