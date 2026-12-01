// 5x7 dot-matrix glyphs ('#' = lit dot)
const GLYPHS = {
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  3: ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  6: ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  7: ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  9: ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  '%': ['##..#', '##..#', '...#.', '..#..', '.#...', '#..##', '#..##'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  '>': ['..#..', '...#.', '#####', '...#.', '..#..', '.....', '.....'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
}

/**
 * Renders text as a grid of dots. Each dot animates between lit/unlit, so
 * changing `text` morphs the characters dot by dot.
 * `accent` is an optional set of character indexes drawn in the accent colour.
 */
export default function DotMatrix({ text, dot = 14, gap = 0.55, color = '#1E1B17', accent = [], accentColor = '#C68A4E', className = '' }) {
  const chars = String(text).split('')
  const step = dot * (1 + gap)
  return (
    <div className={`flex ${className}`} style={{ gap: step }} aria-label={text} role="img">
      {chars.map((ch, ci) => {
        const g = GLYPHS[ch] || GLYPHS[' ']
        const c = accent.includes(ci) ? accentColor : color
        return (
          <div key={ci} className="grid" style={{ gridTemplateColumns: `repeat(5, ${dot}px)`, gap: dot * gap }}>
            {g.flatMap((row, r) =>
              row.split('').map((v, x) => {
                const on = v === '#'
                return (
                  <span
                    key={`${r}-${x}`}
                    className="block rounded-full"
                    style={{
                      width: dot,
                      height: dot,
                      background: c,
                      opacity: on ? 1 : 0.07,
                      transform: `scale(${on ? 1 : 0.5})`,
                      transition: 'opacity 220ms ease, transform 260ms cubic-bezier(.2,.9,.3,1.4), background 300ms',
                      transitionDelay: `${((r * 5 + x) * 7 + ci * 23) % 90}ms`,
                    }}
                  />
                )
              }),
            )}
          </div>
        )
      })}
    </div>
  )
}
