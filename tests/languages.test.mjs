import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { captionCatalog, languages, originalLanguages } from '../web/shared/language-catalog.js';
import { extendedStrings } from '../web/shared/extended-strings.js';
import { sampleEntry, sampleNotes, sampleTitle } from '../web/app/sample.js';
import { realtimeToken } from '../server/gemini.mjs';

test('all fifty interface/caption languages have a native label and an explicit recognition hint', () => {
  assert.equal(Object.keys(languages).length, 50);
  assert.deepEqual(Object.keys(languages), Object.keys(captionCatalog));
  assert.equal(new Set(Object.values(captionCatalog).map(language => language.bcp47)).size, 50);
  for (const [code,language] of Object.entries(captionCatalog)) {
    assert.ok(language.label && language.name && language.bcp47, code);
  }
});

test('all added locales cover every interface message and the offline sample lesson', () => {
  const source = readFileSync(new URL('../web/shared/i18n.js', import.meta.url), 'utf8');
  const baseKeys = [...new Set([...source.matchAll(/(?:^|,)\s*(\w+): \[/gm)].map(match => match[1]))];
  const roleKeys = ['chooseRole','chooseSpeaker','chooseListener','joinCodeHelp','switchToListener','switchToSpeaker','accountMenu','switchNotice'];
  for (const code of Object.keys(languages)) {
    if (!originalLanguages[code]) {
      const messages=extendedStrings[code];assert.ok(messages,code);
      assert.deepEqual([...baseKeys,...roleKeys].filter(key=>!messages[key]?.trim()),[],code);
    }
    assert.ok(sampleTitle[code],code+' sample title');assert.ok(sampleNotes[code],code+' notes');
    for (let i=0;i<8;i++){assert.ok(sampleEntry(i,code).text,code+' sample line '+i);assert.ok(sampleEntry(i,'en').translations[code],code+' sample translation '+i);}
  }
});

test('every newly supported recognition language is bound to the correct Gemini code', async t => {
  let setup;
  t.mock.method(globalThis,'fetch',async (url,options)=>{setup=JSON.parse(options.body).bidiGenerateContentSetup;return Response.json({name:'auth_tokens/test'});});
  for (const [code,language] of Object.entries(captionCatalog)) {
    await realtimeToken({GEMINI_API_KEY:'test-only-key'},code);
    assert.deepEqual(setup.inputAudioTranscription.languageCodes,[language.bcp47],code);
  }
});
