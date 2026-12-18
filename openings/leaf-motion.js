// Air displaced by someone entering the room. olivePose(t) takes seconds and
// returns eight leaf angles in radians, zero at t <= 0 and t >= 7.
//
// Each leaf is its own lightly damped blade on a petiole, pushed by a few
// short puffs that reach it at their own time. Nothing is released from a
// held pose and no two leaves share a clock, so the peaks never line up.
//
// Order: left tip tall, left vertical, left horizontal arcing, top right
// uppermost, top right vertical, high branch left-facing, far right pale,
// right lower wispy.
export function olivePose(t) {
  const RATE = 200, SPAN = 7
  let table = olivePose.table
  if (!table) {
    // [length in photo px, natural Hz, damping ratio, puffs]
    // puff: [arrival s, time to peak s, tip travel in CSS px at scale .60,
    //        flutter Hz, flutter depth]. Positive is clockwise.
    const leaves = [
      [96, 2.1, .42, [[.30, .34, 2.1, 3.3, .22], [4.15, .50, -.7, 2.7, .30]]],
      [84, 2.6, .50, [[.85, .30, 1.3, 4.1, .18]]],
      [90, 1.8, .55, [[2.25, .46, -1.2, 2.9, .25]]],
      [110, 1.9, .38, [[1.40, .38, 2.2, 3.1, .24], [4.55, .60, -.8, 2.3, .35]]],
      [86, 2.8, .48, [[1.90, .28, 1.1, 4.4, .20]]],
      [105, 1.7, .46, [[3.25, .44, -1.8, 2.6, .28]]],
      [100, 2.0, .40, [[2.55, .36, 1.9, 3.4, .22]]],
      [60, 3.6, .33, [[1.65, .22, 1.2, 5.3, .30], [3.40, .20, -.6, 4.7, .35], [4.65, .26, .8, 5.9, .30]]],
    ]
    // Air pressure on the blade: quick onset, long uneven tail.
    function push(puffs, s) {
      let f = 0
      for (const [at, peak, px, hz, depth] of puffs) {
        const u = (s - at) / peak
        if (u <= 0) continue
        f += px * u * u * Math.exp(2 - 2 * u) * (1 + depth * Math.sin(2 * Math.PI * hz * (s - at)))
      }
      return f
    }
    const SUB = 10, dt = 1 / (RATE * SUB), frames = RATE * SPAN
    table = leaves.map(([length, hz, zeta, puffs]) => {
      const w = 2 * Math.PI * hz, track = new Float64Array(frames + 1)
      let x = 0, v = 0
      for (let i = 1; i <= frames; i++) {
        for (let k = 0; k < SUB; k++) {
          const s = ((i - 1) * SUB + k) * dt
          v += (w * w * (push(puffs, s) - x) - 2 * zeta * w * v) * dt
          x += v * dt
        }
        // The air is already still by 5.8 s. This only closes the residue.
        const left = Math.min(1, (SPAN - i / RATE) / 1.2)
        track[i] = x * left * left * (3 - 2 * left) / (length * .6)
      }
      return track
    })
    olivePose.table = table
  }
  if (!(t > 0) || t >= SPAN) return [0, 0, 0, 0, 0, 0, 0, 0]
  const at = t * RATE, i = Math.floor(at), mix = at - i
  return table.map(track => track[i] + (track[i + 1] - track[i]) * mix)
}
