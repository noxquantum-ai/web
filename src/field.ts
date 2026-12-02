/**
 * The page's one visual. A loose cloud of points drifts across the screen: general, rented, somewhere
 * else. As the reader scrolls through the thesis, the points condense into the NoxQuantum mark (an "N"
 * drawn as four ring nodes joined by bonds): compact, specialized, owned.
 */

// The mark, in the 32-unit box of the logo SVG.
const BONDS: [number, number, number, number][] = [
  [9, 23, 9, 9],
  [9, 9, 23, 23],
  [23, 23, 23, 9],
]
const NODES: [number, number][] = [
  [9, 23],
  [9, 9],
  [23, 23],
  [23, 9],
]
const RING = 2.9
const MAX_DELAY = 0.4

interface Point {
  /** Cloud position, as a fraction of the viewport. */
  bx: number
  by: number
  /** Position in the mark, in logo units. */
  mx: number
  my: number
  delay: number
  size: number
  alpha: number
  phase: number
  speed: number
}

/** Small seeded generator, so the field looks the same on every visit. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

function build(count: number): Point[] {
  const rand = random(7)
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5
  // Bonds stop short of the rings, as in the logo, where the node interiors are hollow.
  const trim = RING + 0.9
  const bonds = BONDS.map(([x1, y1, x2, y2]) => {
    const len = Math.hypot(x2 - x1, y2 - y1)
    return { x1, y1, dx: (x2 - x1) / len, dy: (y2 - y1) / len, len: len - 2 * trim }
  })
  const bondLength = bonds.reduce((sum, b) => sum + b.len, 0)
  const ringLength = NODES.length * 2 * Math.PI * RING
  const ringShare = ringLength / (ringLength + bondLength * 1.6)

  const points: Point[] = []
  for (let i = 0; i < count; i++) {
    let mx: number
    let my: number
    if (rand() < ringShare) {
      const [nx, ny] = NODES[Math.floor(rand() * NODES.length)]
      const a = rand() * Math.PI * 2
      const r = RING + (rand() - 0.5) * 1.3
      mx = nx + Math.cos(a) * r
      my = ny + Math.sin(a) * r
    } else {
      let d = rand() * bondLength
      let b = bonds[0]
      for (const bond of bonds) {
        b = bond
        if (d < bond.len) break
        d -= bond.len
      }
      const along = trim + Math.min(d, b.len)
      const across = (rand() - 0.5) * 1.9
      mx = b.x1 + b.dx * along - b.dy * across
      my = b.y1 + b.dy * along + b.dx * across
    }

    // Most of the cloud is spread thin; some of it gathers far off, up and to the right.
    const far = rand() < 0.38
    const bx = far ? 0.86 + gauss() * 0.22 : rand() * 1.2 - 0.1
    const by = far ? 0.16 + gauss() * 0.2 : rand() * 1.2 - 0.1

    points.push({
      bx,
      by,
      mx,
      my,
      delay: rand() * MAX_DELAY,
      size: 0.7 + rand() * rand() * 1.6,
      alpha: 0.35 + rand() * 0.65,
      phase: rand() * Math.PI * 2,
      speed: 0.12 + rand() * 0.3,
    })
  }
  return points
}

export function startField(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) return
  const ctx = context

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const finePointer = window.matchMedia('(pointer: fine)').matches
  const root = document.documentElement
  const own = document.querySelector<HTMLElement>('.beat-own')
  const end = document.querySelector<HTMLElement>('.end')

  let W = 0
  let H = 0
  let dpr = 1
  let narrow = false
  let points: Point[] = []
  let formedAt = 1
  let endFrom = 1
  let endTo = 2
  let shown = 0
  let shownEnd = 0
  let lastOwn = -1
  let frame = 0
  let pointerX = -1e4
  let pointerY = -1e4

  const pageTop = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    W = Math.round(window.innerWidth * dpr)
    H = Math.round(window.innerHeight * dpr)
    canvas.width = W
    canvas.height = H
    const wasNarrow = narrow
    narrow = window.innerWidth <= 760
    if (!points.length || wasNarrow !== narrow) points = build(narrow ? 1100 : 2200)

    // The mark is fully formed when the "Ownership" statement reaches the middle of the screen,
    // and steps forward as the closing section arrives.
    const vh = window.innerHeight
    formedAt = own ? Math.max(1, pageTop(own) + own.offsetHeight / 2 - vh / 2) : vh * 4
    endFrom = formedAt
    endTo = end ? Math.max(endFrom + 1, pageTop(end) + end.offsetHeight / 2 - vh / 2) : endFrom + vh
  }

  function draw(now: number) {
    const still = reduced.matches
    const scrolled = window.scrollY
    const follow = still ? 1 : 0.075
    shown += (clamp(scrolled / formedAt) - shown) * follow
    shownEnd += (clamp((scrolled - endFrom) / (endTo - endFrom)) - shownEnd) * follow
    const condense = smooth(0.1, 1, shown)

    const ownRounded = Math.round(condense * 1000) / 1000
    if (ownRounded !== lastOwn) {
      root.style.setProperty('--own', String(ownRounded))
      lastOwn = ownRounded
    }

    // Where the mark sits: right of the text on wide screens, above it on narrow ones.
    const span = narrow ? Math.min(W * 0.62, H * 0.34) : Math.min(W * 0.3, H * 0.56)
    const scale = (span / 20) * (1 + shownEnd * (narrow ? 0.1 : 0.16))
    const ox = narrow ? W * 0.5 : W * (0.77 - shownEnd * 0.05)
    const oy = narrow ? H * (0.36 - shownEnd * 0.06) : H * 0.5
    // On narrow screens the mark sits behind the text, so it stays dim until the closing section.
    const markLight = narrow ? 0.42 + 0.58 * shownEnd : 1

    const t = still ? 0 : now / 1000
    const drift = 26 * dpr
    const reach = 110 * dpr

    ctx.globalAlpha = 1
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#eeede8'

    for (const p of points) {
      const m = ease(clamp((condense - p.delay) / (1 - MAX_DELAY)))

      const cx =
        p.bx * W +
        Math.sin(t * p.speed + p.phase) * drift +
        Math.sin(p.by * 7 + t * 0.21) * drift * 0.7
      const cy = p.by * H + Math.cos(t * p.speed * 0.8 + p.phase * 1.3) * drift

      const breathe = Math.sin(t * 1.3 + p.phase) * 0.12
      const tx = ox + (p.mx - 16 + breathe) * scale
      const ty = oy + (p.my - 16 - breathe) * scale

      let x = cx + (tx - cx) * m
      let y = cy + (ty - cy) * m

      // The cursor parts the points around it.
      if (finePointer && !still) {
        const dx = x - pointerX
        const dy = y - pointerY
        const d2 = dx * dx + dy * dy
        if (d2 < reach * reach && d2 > 0.01) {
          const d = Math.sqrt(d2)
          const push = (1 - d / reach) ** 2 * 26 * dpr
          x += (dx / d) * push
          y += (dy / d) * push
        }
      }

      const cloudAlpha = p.alpha * 0.32
      const markAlpha = p.alpha * markLight
      ctx.globalAlpha = cloudAlpha + (markAlpha - cloudAlpha) * m
      const s = p.size * dpr * (1 + m * 0.25)
      ctx.fillRect(x - s / 2, y - s / 2, s, s)
    }
  }

  function loop(now: number) {
    draw(now)
    // With reduced motion there is no loop: the field redraws only when the page scrolls.
    frame = reduced.matches ? 0 : requestAnimationFrame(loop)
  }

  function kick() {
    if (!frame) frame = requestAnimationFrame(loop)
  }

  function onResize() {
    layout()
    kick()
  }

  layout()
  kick()
  window.addEventListener('scroll', kick, { passive: true })
  window.addEventListener('resize', onResize)
  reduced.addEventListener('change', kick)
  if (finePointer) {
    window.addEventListener(
      'pointermove',
      (e) => {
        pointerX = e.clientX * dpr
        pointerY = e.clientY * dpr
      },
      { passive: true },
    )
    document.documentElement.addEventListener('pointerleave', () => {
      pointerX = pointerY = -1e4
    })
  }
  // Section positions shift once the web fonts arrive.
  document.fonts?.ready.then(onResize)
}
