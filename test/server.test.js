/**
 * Wrapper server smoke tests
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import { parse } from '../dist/cookie-parser.js';

describe('cookie-parser', () => {
  it('parses simple cookies', () => {
    const cookies = parse('a=1; b=2');
    assert.strictEqual(cookies.a, '1');
    assert.strictEqual(cookies.b, '2');
  });

  it('handles empty string', () => {
    const cookies = parse('');
    assert.deepStrictEqual(cookies, {});
  });

  it('handles values with equals signs', () => {
    const cookies = parse('token=abc=def');
    assert.strictEqual(cookies.token, 'abc=def');
  });
});

describe('channels', () => {
  it('builds telegram config', async () => {
    const { buildChannelConfig } = await import('../dist/channels.js');
    const config = buildChannelConfig('telegram', { token: 'bot123' });
    assert.strictEqual(config.enabled, true);
    assert.strictEqual(config.token, 'bot123');
  });

  it('throws for missing required field', async () => {
    const { buildChannelConfig } = await import('../dist/channels.js');
    assert.throws(() => buildChannelConfig('telegram', {}), /Missing required field/);
  });
});
