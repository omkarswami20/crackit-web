import { useEffect, useMemo, useState } from 'react';

const COLORS = ['#7aa8ff', '#b392ff', '#4fe3c1', '#fbbf24', '#ff7a86', '#3ddc9d'];

// A short burst of falling pieces when every test passes. Purely decorative (aria-hidden).
// The pieces are spread with a fixed formula, so the same render always looks the same.
export default function Confetti({ count = 36 }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 3600);
    return () => clearTimeout(timer);
  }, []);

  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const spread = (Math.sin(i * 12.9898) * 43758.5453) % 1;
        const n = Math.abs(spread);
        return {
          '--x': `${(i / count) * 100 + (n - 0.5) * 6}%`,
          '--c': COLORS[i % COLORS.length],
          '--d': `${2.2 + n * 1.2}s`,
          '--delay': `${(i % 9) * 0.06}s`,
          '--r': `${360 + Math.round(n * 540)}deg`,
          '--dx': `${Math.round((n - 0.5) * 160)}px`,
        };
      }),
    [count]
  );

  if (!visible) return null;
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  );
}
