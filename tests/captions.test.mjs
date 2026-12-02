import test from 'node:test';
import assert from 'node:assert/strict';
import { needsTranslation, captionText, transcriptText } from '../web/app/captions.js';
import { sampleEntry } from '../web/app/sample.js';
import { siteStrings } from '../web/site-translations.js';
import { appStrings } from '../web/shared/app-translations.js';
import { readFileSync } from 'node:fs';

test('auto mode displays only the fixed output language across English, French and Chinese speech', () => {
  const session = { language: 'auto', entries: [] };
  const expected = [0, 1, 2].map(i => sampleEntry(i, 'auto'));
  assert.deepEqual(expected.map(e => e.text), [expected[0].translations.en, expected[1].translations.fr, expected[2].translations.zh]);
  for (const entry of expected) {
    session.entries.push(entry);
    assert.equal(captionText(session, 'en', '原语种的未完成字幕').text, entry.translations.en);
    assert.equal(captionText(session, 'en').translation, '');
    assert.equal(transcriptText(session, entry, 'en'), entry.translations.en);
  }
  assert.equal(needsTranslation(session, 'en'), true);
  assert.equal(captionText(session, 'en', 'Bonjour', 'Hello').text, 'Hello');
  assert.equal(captionText({ language: 'en', entries: [] }, 'en', 'Hello').text, 'Hello');
  assert.equal(captionText({ language: 'fr', entries: [] }, 'en', 'Bonjour', 'Hello').translation, 'Hello');
  session.entries.push({ text: 'Bonjour.', translations: {} });
  assert.deepEqual(captionText(session, 'en', 'Bonjour.'), { text: '', translation: '', pending: true, failed: false });
  assert.equal(transcriptText(session, session.entries.at(-1), 'en'), '');
  session.entries.at(-1).translationErrors = { en: true };
  assert.deepEqual(captionText(session, 'en', 'Bonjour.'), { text: '', translation: '', pending: false, failed: true });
  assert.equal(needsTranslation({ language: 'en' }, 'en'), false);
  for (const target of ['es', 'pt', 'hi', 'ar']) {
    const entry = sampleEntry(6, 'auto');
    assert.equal(transcriptText(session, entry, target), entry.translations[target]);
  }
});

test('every marketing locale translates the full introduction page', () => {
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  const keys = [...new Set([...html.matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(match => match[1]))];
  assert.deepEqual(Object.keys(siteStrings).sort(), ['ar', 'es', 'hi', 'pt']);
  for (const [locale, strings] of Object.entries(siteStrings)) {
    const missing = keys.filter(key => !strings[key]);
    assert.deepEqual(missing, [], `${locale} missing keys`);
  }
});

test('all workspace UI strings and sample lessons exist for every added language', async () => {
  const source = readFileSync(new URL('../web/shared/i18n.js', import.meta.url), 'utf8');
  const keys = [...new Set([...source.matchAll(/(?:^|,)\s*(\w+): \[/gm)].map(match => match[1]))];
  const { sampleTitle, sampleNotes } = await import('../web/app/sample.js');
  for (const locale of ['es', 'pt', 'hi', 'ar']) {
    assert.deepEqual(keys.filter(key => !appStrings[locale]?.[key] && !siteStrings[locale]?.[key]), [], `${locale} missing UI strings`);
    assert.ok(sampleTitle[locale]);
    assert.ok(sampleNotes[locale]);
    for (let i = 0; i < 8; i++) assert.ok(sampleEntry(i, locale).text);
  }
});
