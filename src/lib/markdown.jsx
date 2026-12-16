import { Fragment } from 'react';

// Tiny safe markdown. It builds React elements (never raw HTML), so API text can
// never inject markup. Supports **bold**, `code`, "- " bullets and ``` code blocks.

export function renderInline(text) {
  return String(text)
    .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
    .filter((part) => part !== '')
    .map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
      if (part.startsWith('`') && part.endsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>;
      return <Fragment key={i}>{part}</Fragment>;
    });
}

// Returns a list of blocks: { type: 'p' | 'ul' | 'code', ... }
export function parseBlocks(text) {
  const blocks = [];
  const lines = String(text ?? '').split('\n');
  let list = null;
  let fence = null;

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (fence) {
        blocks.push({ type: 'code', text: fence.join('\n') });
        fence = null;
      } else {
        fence = [];
      }
      continue;
    }
    if (fence) {
      fence.push(line);
      continue;
    }
    if (line.startsWith('- ')) {
      if (!list) {
        list = { type: 'ul', items: [] };
        blocks.push(list);
      }
      list.items.push(line.slice(2));
      continue;
    }
    list = null;
    if (line.trim() !== '') blocks.push({ type: 'p', text: line });
  }
  if (fence) blocks.push({ type: 'code', text: fence.join('\n') });
  return blocks;
}

export function Markdown({ text }) {
  return (
    <div className="md">
      {parseBlocks(text).map((block, i) => {
        if (block.type === 'ul') {
          return (
            <ul key={i}>
              {block.items.map((item, j) => (
                <li key={j}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'code') return <pre key={i}>{block.text}</pre>;
        return <p key={i}>{renderInline(block.text)}</p>;
      })}
    </div>
  );
}
