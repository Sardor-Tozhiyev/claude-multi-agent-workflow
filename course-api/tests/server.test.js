const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../server');
const store = require('../db/store');

test.beforeEach(() => store.reset());

function assertJsonError(res, status) {
  assert.equal(res.status, status);
  assert.match(res.headers['content-type'], /application\/json/);
  assert.equal(typeof res.body.error, 'string');
  assert.notEqual(res.body.error, '');
}

for (const [method, path] of [['post', '/users'], ['put', '/users/1']]) {
  test(`${method.toUpperCase()} ${path} with malformed JSON returns a JSON 400`, async () => {
    const res = await request(app)[method](path)
      .set('Content-Type', 'application/json')
      .send('{"name":');
    assertJsonError(res, 400);
  });

  test(`${method.toUpperCase()} ${path} with an oversized body returns a JSON 413`, async () => {
    // express.json() limits bodies to 100kb by default.
    const res = await request(app)[method](path)
      .send({ name: 'a'.repeat(200 * 1024), email: 'a@example.com' });
    assertJsonError(res, 413);
  });
}

for (const [method, path] of [['get', '/nope'], ['delete', '/users/1']]) {
  test(`${method.toUpperCase()} ${path} returns a JSON 404`, async () => {
    const res = await request(app)[method](path);
    assertJsonError(res, 404);
  });
}
