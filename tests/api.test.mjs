import { captionCatalog } from '../web/shared/language-catalog.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { localDB } from '../server/local-db.mjs';
import { handleAPI } from '../server/api.mjs';
import { escapeHTML } from '../web/shared/icons.js';

function setup(t, env = {}) {
  const DB = localDB(); t.after(() => DB.close());
  const request = async (path, { method = 'GET', body, token, roomToken, guestToken, ip = 'test' } = {}) => {
    const headers = { 'Content-Type':'application/json', 'CF-Connecting-IP':ip };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (roomToken) headers['X-Room-Token'] = roomToken;
    if (guestToken) headers['X-Guest-Token'] = guestToken;
    const result = await handleAPI(new Request(`https://test.example${path}`, { method, headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }), { ...env, DB });
    return { status: result.status, data: await result.json() };
  };
  const register = async (email = 'teacher@example.test') => (await request('/api/auth/register', {
    method:'POST', body:{email,password:'correct-horse-24',name:'Test teacher'},
  })).data;
  return { DB, request, register };
}

test('accounts hash passwords and tokens; login and logout enforce authentication', async t => {
  const { DB, request, register } = setup(t);
  const account = await register();
  assert.equal(account.token.length,64);
  assert.equal(account.user.email,'teacher@example.test');
  const stored = await DB.prepare('SELECT * FROM users').first();
  assert.notEqual(stored.password,'correct-horse-24'); assert.equal(stored.password.length,64);
  const tokenRow = await DB.prepare('SELECT * FROM tokens').first(); assert.notEqual(tokenRow.hash,account.token);
  assert.equal((await request('/api/auth/me')).status,401);
  assert.equal((await request('/api/auth/me',{token:account.token})).data.user.id,account.user.id);
  const bad = await request('/api/auth/login',{method:'POST',body:{email:'teacher@example.test',password:'wrong-password'}});
  assert.equal(bad.status,401);
  const good = await request('/api/auth/login',{method:'POST',body:{email:'TEACHER@example.test',password:'correct-horse-24'}});
  assert.equal(good.status,200);
  await request('/api/auth/logout',{method:'POST',body:{},token:good.data.token});
  assert.equal((await request('/api/auth/me',{token:good.data.token})).status,401);
});

test('only the presenter publishes; guests read by room token and cannot join after ending', async t => {
  const { request, register } = setup(t);
  const a = await register(), b = await register('other@example.test');
  const result = await request('/api/rooms',{method:'POST',token:a.token,body:{title:'Inheritance',language:'en',demo:true}});
  assert.equal(result.status,201); const room = result.data.room;
  assert.match(room.code,/^[A-Z2-9]{6}$/); assert.equal(room.owner,undefined);
  assert.equal((await request(`/api/rooms/${room.id}`)).status,403);
  assert.equal((await request(`/api/rooms/${room.id}`,{token:b.token})).status,403);
  const joined = await request('/api/rooms/join',{method:'POST',body:{code:room.code}});
  assert.equal(joined.status,200); const roomToken = joined.data.token;
  const entry = {id:crypto.randomUUID(),text:'A dog is an animal.',translations:{zh:'狗是一种动物。'},time:12000};
  assert.equal((await request(`/api/rooms/${room.id}/segments`,{method:'POST',roomToken,body:entry})).status,403);
  assert.equal((await request(`/api/rooms/${room.id}/segments`,{method:'POST',token:a.token,body:entry})).status,200);
  await request(`/api/rooms/${room.id}/segments`,{method:'POST',token:a.token,body:{...entry,text:'A Dog is an Animal.'}});
  const view = (await request(`/api/rooms/${room.id}`,{roomToken})).data;
  assert.equal(view.entries.length,1); assert.equal(view.entries[0].text,'A Dog is an Animal.');
  await request(`/api/rooms/${room.id}/end`,{method:'POST',token:a.token,body:{}});
  assert.equal((await request('/api/rooms/join',{method:'POST',body:{code:room.code}})).status,404);
  assert.equal((await request(`/api/rooms/${room.id}/segments`,{method:'POST',token:a.token,body:entry})).status,410);
  assert.equal((await request(`/api/rooms/${room.id}`,{roomToken})).data.entries.length,1);
});

test('live drafts reach classroom listeners without entering saved transcript and reject stale updates', async t => {
  const { request, register } = setup(t);
  const owner = await register();
  const room = (await request('/api/rooms', { method: 'POST', token: owner.token,
    body: { title: 'Live lesson', language: 'auto' } })).data.room;
  const listener = (await request('/api/rooms/join', { method: 'POST', body: { code: room.code } })).data.token;
  const path = `/api/rooms/${room.id}/draft`;
  assert.equal((await request(path, { method: 'POST', roomToken: listener,
    body: { text: 'Hello', revision: 1 } })).status, 403);
  assert.equal((await request(path, { method: 'POST', token: owner.token,
    body: { text: 'Hello', revision: 1 } })).status, 200);
  await request(path, { method: 'POST', token: owner.token,
    body: { text: 'Hello my name is', revision: 3 } });
  await request(path, { method: 'POST', token: owner.token,
    body: { text: 'Hello my', revision: 2 } });
  const view = (await request(`/api/rooms/${room.id}`, { roomToken: listener })).data;
  assert.equal(view.draft.text, 'Hello my name is');
  assert.deepEqual(view.entries, []);
  await request(path, { method: 'POST', token: owner.token, body: { text: '', revision: 4 } });
  assert.equal((await request(`/api/rooms/${room.id}`, { roomToken: listener })).data.draft.text, '');
  await request(`/api/rooms/${room.id}/end`, { method: 'POST', token: owner.token, body: {} });
  assert.equal((await request(`/api/rooms/${room.id}`, { roomToken: listener })).data.draft, null);
});

test('saved text belongs to its account; updates and deletion cannot cross account boundaries', async t => {
  const { request, register } = setup(t);
  const a = await register(), b = await register('student@example.test');
  const record = {id:crypto.randomUUID(),title:'Test lesson',language:'en',notesLanguage:'fr',notes:'# Notes',created:Date.now(),duration:30000,
    entries:[{id:crypto.randomUUID(),text:'Original content',time:0,translations:{zh:'内容'}}]};
  assert.equal((await request('/api/sessions',{method:'POST',token:a.token,body:record})).status,200);
  assert.equal((await request('/api/sessions',{token:a.token})).data.sessions.length,1);
  assert.equal((await request('/api/sessions',{token:b.token})).data.sessions.length,0);
  assert.equal((await request('/api/sessions',{method:'POST',token:b.token,body:record})).status,403);
  await request(`/api/sessions/${record.id}`,{method:'DELETE',token:b.token});
  assert.equal((await request('/api/sessions',{token:a.token})).data.sessions.length,1);
  await request('/api/sessions',{method:'POST',token:a.token,body:{...record,notes:'Edited notes'}});
  assert.equal((await request('/api/sessions',{token:a.token})).data.sessions[0].notes,'Edited notes');
  await request(`/api/sessions/${record.id}`,{method:'DELETE',token:a.token});
  assert.equal((await request('/api/sessions',{token:a.token})).data.sessions.length,0);
});

test('AI cannot be silently substituted with samples; only supported languages are accepted', async t => {
  const { request, register } = setup(t), a = await register();
  assert.equal((await request('/api/config')).data.aiReady,false);
  assert.deepEqual((await request('/api/config')).data.languages, Object.keys(captionCatalog));
  assert.equal((await request('/api/realtime/token',{method:'POST',body:{language:'en'}})).status,401);
  for (const [path,body] of [['/api/realtime/token',{language:'en'}],['/api/translate',{language:'fr',text:'Hello'}],['/api/notes',{language:'zh',transcript:'A transcript.'}]]) {
    const result = await request(path,{method:'POST',token:a.token,body});
    assert.equal(result.status,503); assert.equal(result.data.error,'AI_NOT_CONFIGURED');
  }
  assert.equal((await request('/api/realtime/token',{method:'POST',token:a.token,body:{language:'xx'}})).data.error,'INVALID_LANGUAGE');
});

test('expired credentials, malformed text and room-ID collisions are rejected', async t => {
  const { DB, request, register } = setup(t); const a = await register();
  const room = async title => (await request('/api/rooms',{method:'POST',token:a.token,body:{title,language:'en'}})).data.room;
  const one = await room('One'), two = await room('Two');
  const entry = {id:crypto.randomUUID(),text:'Text',time:0};
  await request(`/api/rooms/${one.id}/segments`,{method:'POST',token:a.token,body:entry});
  assert.equal((await request(`/api/rooms/${two.id}/segments`,{method:'POST',token:a.token,body:entry})).status,403);
  assert.equal((await request(`/api/rooms/${one.id}/segments`,{method:'POST',token:a.token,body:{...entry,time:-5}})).status,400);
  assert.equal(escapeHTML('<img onerror="x"> &'), '&lt;img onerror=&quot;x&quot;&gt; &amp;');
  await DB.prepare('UPDATE tokens SET expires=0').run();
  assert.equal((await request('/api/auth/me',{token:a.token})).status,401);
});

test('join-code guessing is rate limited', async t => {
  const { request } = setup(t);
  let result;
  for(let i=0;i<31;i++) result=await request('/api/rooms/join',{method:'POST',body:{code:'ABCDEF'}});
  assert.equal(result.status,429); assert.equal(result.data.error,'RATE_LIMITED');
});

test('guests reach live AI without registration and cannot access account history', async t => {
  const { DB, request } = setup(t);
  const created = await request('/api/guest', { method: 'POST', body: {} });
  assert.equal(created.status, 201);
  const guestToken = created.data.token;
  assert.match(guestToken, /^[a-f0-9]{64}$/);
  const stored = await DB.prepare('SELECT * FROM guests').first();
  assert.notEqual(stored.hash, guestToken);
  assert.equal((await DB.prepare('SELECT COUNT(*) AS n FROM users').first()).n, 0);
  const reused = await request('/api/guest', { method: 'POST', body: {}, guestToken });
  assert.equal(reused.data.token, guestToken);
  for (const [path, body] of [
    ['/api/realtime/token', { language: 'en' }],
    ['/api/translate', { language: 'fr', text: 'Hello' }],
    ['/api/notes', { language: 'zh', transcript: 'Lesson transcript.' }],
  ]) {
    const result = await request(path, { method: 'POST', body, guestToken });
    assert.equal(result.status, 503);
    assert.equal(result.data.error, 'AI_NOT_CONFIGURED');
  }
  for (const [path, method] of [['/api/auth/me', 'GET'], ['/api/sessions', 'GET'], ['/api/sessions', 'POST'], ['/api/sessions/example', 'DELETE']]) {
    assert.equal((await request(path, { method, guestToken, ...(method === 'POST' ? { body: {} } : {}) })).status, 401);
  }
  assert.equal((await request('/api/auth/me', { token: guestToken })).status, 401);
  await DB.prepare('UPDATE guests SET expires=0').run();
  const expired = await request('/api/realtime/token', { method: 'POST', guestToken, body: { language: 'en' } });
  assert.equal(expired.status, 401);
  assert.equal(expired.data.error, 'GUEST_EXPIRED');
  const renewed = await request('/api/guest', { method: 'POST', guestToken, body: {} });
  assert.equal(renewed.status, 201);
  assert.notEqual(renewed.data.token, guestToken);
});

test('guest microphone, translation and notes call the provider with no account (mock transport)', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    if (url.endsWith('/auth_tokens')) return Response.json({ name: 'auth_tokens/mock-short-lived-secret' });
    return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: calls.length === 2 ? 'Bonjour' : '# Notes\nA test lesson.' }] } }] });
  });
  const { request } = setup(t, { GEMINI_API_KEY: 'test-provider-key' });
  const guestToken = (await request('/api/guest', { method: 'POST', body: {} })).data.token;
  const live = await request('/api/realtime/token', { method: 'POST', guestToken, body: { language: 'fr' } });
  assert.equal(live.status, 200);
  assert.equal(live.data.value, 'auth_tokens/mock-short-lived-secret');
  assert.deepEqual(calls[0].body.bidiGenerateContentSetup.inputAudioTranscription.languageCodes, ['fr-FR']);
  const translated = await request('/api/translate', { method: 'POST', guestToken, body: { language: 'fr', text: 'Hello' } });
  assert.equal(translated.data.text, 'Bonjour');
  const notes = await request('/api/notes', { method: 'POST', guestToken, body: { language: 'en', transcript: '[00:00] A test lesson.' } });
  assert.equal(notes.status, 200);
  assert.match(notes.data.text, /A test lesson/);
  assert.equal(calls.length, 3);
  const invalid = await request('/api/realtime/token', { method: 'POST', guestToken, body: { language: 'xx' } });
  assert.equal(invalid.data.error, 'INVALID_LANGUAGE');
  assert.equal(calls.length, 3);
});

test('auto input keeps the classroom language marker and requests Gemini automatic language detection', async t => {
  const providerCalls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    providerCalls.push({ url, body: JSON.parse(options.body) });
    return Response.json({ name: 'auth_tokens/mock-secret' });
  });
  const { request } = setup(t, { GEMINI_API_KEY: 'test-provider-key' });
  const guestToken = (await request('/api/guest', { method: 'POST', body: {} })).data.token;
  const room = await request('/api/rooms', { method: 'POST', guestToken,
    body: { title: 'Mixed language lesson', language: 'auto' } });
  assert.equal(room.status, 201);
  const joined = await request('/api/rooms/join', { method: 'POST', body: { code: room.data.room.code } });
  assert.equal(joined.data.room.language, 'auto');
  const token = await request('/api/realtime/token', { method: 'POST', guestToken, body: { language: 'auto' } });
  assert.equal(token.status, 200);
  assert.deepEqual(providerCalls[0].body.bidiGenerateContentSetup.inputAudioTranscription, { languageCodes: [], mode: 'VERBATIM' });
  assert.equal(providerCalls[0].body.bidiGenerateContentSetup.realtimeInputConfig.automaticActivityDetection.silenceDurationMs, 700);
  assert.equal((await request('/api/realtime/token', { method: 'POST', guestToken, body: { language: 'xx' } })).data.error, 'INVALID_LANGUAGE');
  assert.equal(providerCalls.length, 1);
});

test('guest presenters own only their rooms and retain control after signing in', async t => {
  const { request, register } = setup(t);
  const host = (await request('/api/guest', { method: 'POST', body: {} })).data.token;
  const other = (await request('/api/guest', { method: 'POST', body: {} })).data.token;
  const created = await request('/api/rooms', { method: 'POST', guestToken: host, body: { title: 'Guest class', language: 'en', demo: true } });
  assert.equal(created.status, 201);
  const room = created.data.room;
  const joined = await request('/api/rooms/join', { method: 'POST', body: { code: room.code } });
  assert.equal(joined.status, 200);
  const entry = { id: crypto.randomUUID(), text: 'Guest presenter text.', time: 0 };
  assert.equal((await request(`/api/rooms/${room.id}/segments`, { method: 'POST', guestToken: other, body: entry })).status, 403);
  assert.equal((await request(`/api/rooms/${room.id}/segments`, { method: 'POST', roomToken: joined.data.token, body: entry })).status, 403);
  assert.equal((await request(`/api/rooms/${room.id}/segments`, { method: 'POST', guestToken: host, body: entry })).status, 200);
  assert.equal((await request(`/api/rooms/${room.id}`, { roomToken: joined.data.token })).data.entries[0].text, entry.text);
  assert.equal((await request(`/api/rooms/${room.id}`, { guestToken: other })).status, 403);
  assert.equal((await request(`/api/rooms/${room.id}/end`, { method: 'POST', guestToken: other, body: {} })).status, 403);
  const account = await register();
  assert.equal((await request(`/api/rooms/${room.id}/end`, { method: 'POST', token: account.token, guestToken: host, body: {} })).status, 200);
  assert.equal((await request('/api/rooms/join', { method: 'POST', body: { code: room.code } })).status, 404);
});

test('guest token creation is limited independently of accounts', async t => {
  const { request } = setup(t);
  let result;
  for (let i = 0; i < 21; i++) result = await request('/api/guest', { method: 'POST', body: {} });
  assert.equal(result.status, 429);
  assert.equal(result.data.error, 'RATE_LIMITED');
});

test('new caption and notes languages work for guests and saved sessions without changing ownership', async t => {
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push(JSON.parse(options.body));
    return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:'テスト用の翻訳'}]}}]});
  });
  const {request,register}=setup(t,{GEMINI_API_KEY:'test-provider-key'});
  const guestToken=(await request('/api/guest',{method:'POST',body:{}})).data.token;
  for(const language of ['ja','ko','de','fa','uz']){
    const translated=await request('/api/translate',{method:'POST',guestToken,body:{text:'The lesson begins.',language}});
    assert.equal(translated.status,200,language);
    const notes=await request('/api/notes',{method:'POST',guestToken,body:{transcript:'[00:00] The lesson begins.',language}});
    assert.equal(notes.status,200,language);
  }
  assert.equal(calls.length,10);
  const account=await register();
  const saved={id:'language-fixture',title:'Multilingual lesson',language:'ja',notesLanguage:'ko',entries:[{id:'multi-entry',text:'こんにちは',translations:{de:'Guten Tag',fa:'سلام'},time:0}],notes:'학습 노트'};
  assert.equal((await request('/api/sessions',{method:'POST',token:account.token,body:saved})).status,200);
  const result=(await request('/api/sessions',{token:account.token})).data.sessions[0];
  assert.equal(result.language,'ja');assert.equal(result.notesLanguage,'ko');assert.equal(result.entries[0].translations.fa,'سلام');
});

test('inline title edits enforce twenty characters, preserve other saved fields and reject other accounts', async t => {
  const {request,register}=setup(t);const owner=await register();const other=await register('another-title-owner@example.test');
  const record={id:'title-edit-fixture',title:'Original title',language:'en',notesLanguage:'fr',notes:'Keep the saved notes.',entries:[{id:'title-entry',text:'Keep the transcript.',time:1000}]};
  await request('/api/sessions',{method:'POST',token:owner.token,body:record});
  const route='/api/sessions/title-edit-fixture/title';
  assert.equal((await request(route,{method:'POST',body:{title:'No access'}})).status,401);
  assert.equal((await request(route,{method:'POST',token:other.token,body:{title:'Wrong owner'}})).status,403);
  for(const title of [' ', 'a'.repeat(21),'line\nbreak'])assert.equal((await request(route,{method:'POST',token:owner.token,body:{title}})).status,400);
  const title='🙂'.repeat(20);const result=await request(route,{method:'POST',token:owner.token,body:{title}});
  assert.equal(result.status,200);assert.equal(result.data.title,title);
  const saved=(await request('/api/sessions',{token:owner.token})).data.sessions[0];
  assert.equal(saved.title,title);assert.equal(saved.notes,record.notes);assert.equal(saved.entries[0].text,record.entries[0].text);assert.equal(saved.notesLanguage,'fr');
});
