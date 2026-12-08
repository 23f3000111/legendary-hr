/** A chip's days on a week calendar, as column indexes 0 (Monday) to 6, both ends included. */
export interface Span {
  start: number
  end: number
}

/**
 * The lane (row) for each chip, in the order given: earlier chips first and,
 * on the same day, longer ones, each on the first lane where its days are free.
 */
export function layoutLanes(spans: Span[]): number[] {
  const order = spans
    .map((s, i) => ({ ...s, i }))
    .sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start) || a.i - b.i)
  const laneEnds: number[] = []
  const lanes = new Array<number>(spans.length)
  for (const s of order) {
    let lane = laneEnds.findIndex((end) => end < s.start)
    if (lane === -1) lane = laneEnds.length
    laneEnds[lane] = s.end
    lanes[s.i] = lane
  }
  return lanes
}
