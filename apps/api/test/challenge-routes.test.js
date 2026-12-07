import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  if (server?.listening) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('GET /challenges returns usable sample records and filter facets', async () => {
  const response = await fetch(`${baseUrl}/challenges`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.total, 4);
  assert.equal(body.data.sampleData, true);
  assert.ok(body.data.facets.skills.includes('React'));
});

test('GET /challenges applies combined search and difficulty filters', async () => {
  const response = await fetch(`${baseUrl}/challenges?q=task&difficulty=Intermediate&skill=MongoDB`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(body.data.items.map(({ slug }) => slug), ['taskflow-api']);
});

test('GET /challenges rejects invalid filters and missing details predictably', async () => {
  const invalid = await fetch(`${baseUrl}/challenges?difficulty=Expert`);
  const missing = await fetch(`${baseUrl}/challenges/not-a-real-brief`);
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error.code, 'INVALID_FILTER');
  assert.equal(missing.status, 404);
  assert.equal((await missing.json()).error.code, 'CHALLENGE_NOT_FOUND');
});

test('GET /challenges/:slug returns the full acceptance brief', async () => {
  const response = await fetch(`${baseUrl}/challenges/taskflow-api`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.data.slug, 'taskflow-api');
  assert.equal(body.data.sampleData, true);
  assert.ok(body.data.acceptanceCriteria.length > 0);
  assert.ok(body.data.starterInstructions.length > 0);
});
