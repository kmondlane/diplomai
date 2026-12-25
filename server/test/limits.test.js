import test from 'node:test';
import assert from 'node:assert/strict';
import { perMinute, visitorOf } from '../limits.js';

test('changing address inside one IPv6 block does not make a new visitor', () => {
  assert.equal(visitorOf('2001:db8:1:2:aaaa::1'), visitorOf('2001:db8:1:2:bbbb:cccc:dddd:eeee'));
  assert.equal(visitorOf('2001:db8:1:2::1'), visitorOf('2001:0db8:0001:0002:0:0:0:9'));
  assert.notEqual(visitorOf('2001:db8:1:2::1'), visitorOf('2001:db8:1:3::1'));
  assert.equal(visitorOf('::ffff:192.0.2.7'), '192.0.2.7');
  assert.notEqual(visitorOf('192.0.2.7'), visitorOf('192.0.2.8'));
  assert.equal(visitorOf(undefined), '');
});

test('the limit counts the block', () => {
  const limit = perMinute(2, 'Slow down.');
  const ask = (ip) => {
    let status = 200;
    const res = { set: () => res, status: (code) => { status = code; return res; }, json: () => res };
    limit({ ip }, res, () => {});
    return status;
  };
  assert.deepEqual(['2001:db8::1', '2001:db8::2', '2001:db8::3', '192.0.2.7'].map(ask), [200, 200, 429, 200]);
});
