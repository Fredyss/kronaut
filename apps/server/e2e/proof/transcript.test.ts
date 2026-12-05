import { describe, expect, it } from 'vitest';
import { redact } from './redact.ts';
import { toolCalls } from './transcript.ts';

describe('toolCalls', () => {
  it('reads tool calls in order from both log shapes and skips other lines', () => {
    const log = [
      JSON.stringify({
        type: 'assistant',
        message: { content: [{ type: 'tool_use', name: 'mcp__kronaut__get_brand_context' }] },
      }),
      'not json',
      JSON.stringify({
        type: 'item.completed',
        item: { type: 'mcp_tool_call', tool: 'draft_campaign' },
      }),
      JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: 'done' }] } }),
    ].join('\n');
    expect(toolCalls(log)).toEqual([
      { name: 'get_brand_context', index: 0 },
      { name: 'draft_campaign', index: 1 },
    ]);
  });
});

describe('redact', () => {
  it('removes keys, bearer tokens, secret fields and the given secrets', () => {
    const text = [
      'key kro_0123456789abcdef_SECRETsecretSECRET',
      'Authorization: Bearer abc.def-ghi',
      '{"token":"t0ps3cret","ok":1}',
      'passed sk-live-123456789',
    ].join('\n');
    expect(redact(text, ['sk-live-123456789'])).toBe(
      [
        'key [redacted]',
        'Authorization: Bearer [redacted]',
        '{"token":"[redacted]","ok":1}',
        'passed [redacted]',
      ].join('\n'),
    );
  });
});
