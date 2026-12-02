import test from 'node:test';
import assert from 'node:assert/strict';
import { WorkspaceRole } from '../web/app/workspace-role.js';
import { workspaceStrings } from '../web/shared/workspace-strings.js';

test('first visit needs a role; returning visits retain it and logout resets only the role', () => {
  const values = new Map([['cc-theme', 'dark'], ['cc-size', '44'], ['cc-translation', 'zh']]);
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const roles = new WorkspaceRole(storage);
  assert.equal(roles.value, null);
  roles.select('speaker');
  assert.equal(new WorkspaceRole(storage).value, 'speaker');
  roles.select('listener');
  assert.equal(new WorkspaceRole(storage).value, 'listener');
  assert.equal(values.get('cc-theme'), 'dark');
  assert.equal(values.get('cc-size'), '44');
  assert.equal(values.get('cc-translation'), 'zh');
  roles.clear();
  assert.equal(roles.value, null);
  assert.deepEqual([...values], [['cc-theme', 'dark'], ['cc-size', '44'], ['cc-translation', 'zh']]);
  values.set('cc-workspace-role', 'invalid-role');
  assert.equal(roles.value, null);
  assert.throws(() => roles.select('admin'), { message: 'INVALID_INPUT' });
});

test('role onboarding and revised navigation have translations in all seven locales', () => {
  const keys = Object.keys(workspaceStrings.en);
  for (const locale of ['en', 'fr', 'zh', 'es', 'pt', 'hi', 'ar']) {
    assert.deepEqual(keys.filter(key => !workspaceStrings[locale][key]), []);
  }
  assert.equal(workspaceStrings.en.dashboard, 'Home');
  assert.equal(workspaceStrings.en.library, 'Saved Sessions');
});
