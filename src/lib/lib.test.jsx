import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Markdown, parseBlocks } from './markdown.jsx';
import { deepEqual } from './deepEqual.js';

describe('markdown renderer', () => {
  it('renders bold, inline code and bullets', () => {
    const html = renderToStaticMarkup(<Markdown text={'**Input:** `n`\n- one\n- two'} />);
    expect(html).toContain('<strong>Input:</strong>');
    expect(html).toContain('<code>n</code>');
    expect(html).toContain('<li>one</li>');
    expect(html).toContain('<li>two</li>');
  });

  it('never turns text from the API into HTML (no injection)', () => {
    const html = renderToStaticMarkup(<Markdown text={'<img src=x onerror=alert(1)> and <script>alert(1)</script>'} />);
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<script');
    expect(html).toContain('&lt;img');
  });

  it('supports fenced code blocks', () => {
    const blocks = parseBlocks('before\n```\nconst a = 1;\n```\nafter');
    expect(blocks.map((b) => b.type)).toEqual(['p', 'code', 'p']);
    expect(blocks[1].text).toBe('const a = 1;');
  });

  it('handles empty and missing text', () => {
    expect(parseBlocks('')).toEqual([]);
    expect(parseBlocks(undefined)).toEqual([]);
  });
});

describe('deepEqual (used to grade test cases)', () => {
  it('compares primitives, arrays and objects', () => {
    expect(deepEqual(1, 1)).toBe(true);
    expect(deepEqual('1', 1)).toBe(false);
    expect(deepEqual([1, 2, 3], [1, 2, 3])).toBe(true);
    expect(deepEqual([1, 2, 3], [3, 2, 1])).toBe(false);
    expect(deepEqual({ a: 1, b: [2] }, { b: [2], a: 1 })).toBe(true);
    expect(deepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
  });

  it('does not confuse null, arrays and objects', () => {
    expect(deepEqual(null, {})).toBe(false);
    expect(deepEqual([], {})).toBe(false);
    expect(deepEqual(undefined, null)).toBe(false);
    expect(deepEqual({ a: undefined }, { b: undefined })).toBe(false);
  });
});
