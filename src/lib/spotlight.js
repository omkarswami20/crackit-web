// Cursor spotlight: lets the CSS draw a soft glow that follows the pointer inside a card.
// One listener for the whole page; it only writes two CSS variables, so it is very cheap.
export const SPOTLIGHT_SELECTOR = '.card.link, .tile, .qlist a';

export function trackSpotlight(target = window) {
  const onMove = (event) => {
    const card = event.target?.closest?.(SPOTLIGHT_SELECTOR);
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${event.clientX - box.left}px`);
    card.style.setProperty('--my', `${event.clientY - box.top}px`);
  };
  target.addEventListener('pointermove', onMove, { passive: true });
  return () => target.removeEventListener('pointermove', onMove);
}
