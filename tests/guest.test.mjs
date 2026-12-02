import test from 'node:test';
import assert from 'node:assert/strict';
import { GuestAccess } from '../web/app/guest.js';

function storage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
}

test('concurrent guest actions share one temporary identity across a page reload', async () => {
  const saved = storage(), access = new GuestAccess(saved);
  let calls = 0, finish;
  const api = () => { calls++; return new Promise(resolve => { finish = resolve; }); };
  const a = access.ensure(api), b = access.ensure(api);
  assert.equal(calls, 1);
  finish({ token: 'guest-token', expires: Date.now() + 60000 });
  await Promise.all([a, b]);
  const reloaded = new GuestAccess(saved);
  await reloaded.ensure(async () => {
    calls++;
    return { token: 'guest-token', expires: Date.now() + 60000 };
  });
  assert.equal(calls, 2);
  assert.equal(reloaded.token, access.token);
});

test('a locally unexpired guest token is replaced when the server lost its database', async () => {
  const saved = storage();
  saved.setItem('cc-guest-token', 'previous-database-token');
  saved.setItem('cc-guest-expires', String(Date.now() + 86400000));
  const access = new GuestAccess(saved);
  let requests = 0;
  await access.ensure(async () => {
    requests++;
    assert.equal(access.token, 'previous-database-token');
    return { token: 'current-database-token', expires: Date.now() + 86400000 };
  });
  assert.equal(requests, 1);
  assert.equal(access.token, 'current-database-token');
  assert.equal(new GuestAccess(saved).token, 'current-database-token');
});

test('failed or expired guest creation can retry and a service switch clears the previous token', async () => {
  const saved = storage();
  saved.setItem('cc-guest-token', 'expired'); saved.setItem('cc-guest-expires', '1');
  const access = new GuestAccess(saved);
  await assert.rejects(access.ensure(async () => { throw new Error('offline'); }), /offline/);
  assert.equal(access.token, '');
  await access.ensure(async () => ({ token: 'new-service-token', expires: Date.now() + 60000 }));
  assert.equal(access.token, 'new-service-token');
  access.clear();
  assert.equal(access.token, '');
  assert.equal(new GuestAccess(saved).token, '');
});
