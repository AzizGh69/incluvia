import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { authPath, nextFrom, safeNext } from './redirect.ts';

describe('return page after login', () => {
  it('keeps a page of the app, with its query and anchor', () => {
    assert.equal(safeNext('/place/20000000-0000-4000-8000-100000000002'), '/place/20000000-0000-4000-8000-100000000002');
    assert.equal(safeNext('/place/abc#write-review'), '/place/abc#write-review');
    assert.equal(safeNext('/?view=list'), '/?view=list');
  });

  it('goes to the map for anything outside the app', () => {
    for (const next of ['https://evil.example', '//evil.example', '/\\evil.example', '/\t/evil.example', 'javascript:alert(1)', 'place/abc', '', null, undefined]) {
      assert.equal(safeNext(next), '/', String(next));
    }
  });

  it('never returns to the login or sign-up page, which would loop', () => {
    assert.equal(safeNext('/login'), '/');
    assert.equal(safeNext('/signup?next=/place/abc'), '/');
  });

  it('puts the page in the address of the login page, and reads it back', () => {
    const path = authPath('login', '/place/abc#write-review');
    assert.equal(path, '/login?next=%2Fplace%2Fabc%23write-review');
    assert.equal(nextFrom(path.slice(path.indexOf('?'))), '/place/abc#write-review');
    assert.equal(authPath('signup', '/'), '/signup');
    assert.equal(authPath('login', 'https://evil.example'), '/login');
    assert.equal(nextFrom('?next=https://evil.example'), '/');
  });
});
