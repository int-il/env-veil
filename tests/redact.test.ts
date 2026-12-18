import test from 'node:test';
import assert from 'node:assert/strict';
import { isSecretKey, redactEnv, redactJson, redactText } from '../src/redact.ts';

test('redacts default env keys', () => {
  const input = 'API_TOKEN=abc\nDEBUG=true\n';
  const output = redactEnv(input);
  assert.match(output, /API_TOKEN=\[REDACTED\]/);
  assert.match(output, /DEBUG=true/);
});

test('keeps comments and export prefix', () => {
  const input = '# note\nexport DB_PASSWORD=hunter2\n';
  const output = redactEnv(input);
  assert.equal(output, '# note\nexport DB_PASSWORD=[REDACTED]\n');
});

test('honors extra keys', () => {
  const input = 'CUSTOM_FIELD=value\nOTHER=value\n';
  const output = redactEnv(input, { keys: ['CUSTOM_FIELD'] });
  assert.match(output, /CUSTOM_FIELD=\[REDACTED\]/);
  assert.match(output, /OTHER=value/);
});

test('uses custom placeholder', () => {
  const output = redactEnv('SECRET=abc\n', { placeholder: '***' });
  assert.equal(output, 'SECRET=***\n');
});

test('leaves empty secret values alone', () => {
  assert.equal(redactEnv('SECRET=\n'), 'SECRET=\n');
});

test('walks nested json', () => {
  const input = { token: 'abc', nested: { password: 'pw', keep: 1 }, list: [{ secret: 'x' }] };
  const output = redactJson(input, { placeholder: '<hidden>' });
  assert.deepEqual(output, {
    token: '<hidden>',
    nested: { password: '<hidden>', keep: 1 },
    list: [{ secret: '<hidden>' }],
  });
});

test('redacts json text and formats output', () => {
  const output = redactText('{"AUTH":"abc","name":"demo"}', 'json');
  assert.match(output, /"AUTH": "\[REDACTED\]"/);
  assert.match(output, /"name": "demo"/);
});

test('detects secret key names', () => {
  assert.equal(isSecretKey('STRIPE_SECRET'), true);
  assert.equal(isSecretKey('PUBLIC_NAME'), false);
  assert.equal(isSecretKey('CUSTOM', { keys: ['custom'] }), true);
});
