import type { ReviewPoint } from "./review";

export type TurningPoint = {
  before: ReviewPoint;
  after: ReviewPoint;
  loss: number;
  missesMate: boolean;
  allowsMate: boolean;
};

// The search scores are White-relative; rank only mistakes for the side that
// actually moved. Mate scores are signals, not literal pawn counts.
const MATE_SCORE = 990;
const MIN_SWING = 0.9;

export function findTurningPoint(points: ReviewPoint[]): TurningPoint | null {
  let best: TurningPoint | null = null;
  let bestRank = 0;
  for (let i = 1; i < points.length; i++) {
    const before = points[i - 1],
      after = points[i];
    if (
      after.ply !== before.ply + 1 ||
      before.turn === after.turn ||
      before.depth < 1 ||
      (!after.terminal && after.depth < 1) ||
      !before.san ||
      !before.suggested ||
      before.san === before.suggested
    )
      continue;
    const direction = before.turn === "w" ? 1 : -1;
    const from = before.score * direction,
      to = after.score * direction;
    const missesMate = from >= MATE_SCORE && to < MATE_SCORE;
    const allowsMate = from > -MATE_SCORE && to <= -MATE_SCORE;
    if (
      (from >= MATE_SCORE && to >= MATE_SCORE) ||
      (from <= -MATE_SCORE && to <= -MATE_SCORE)
    )
      continue;
    const loss = from - to;
    if (loss < MIN_SWING) continue;
    const rank =
      missesMate && allowsMate
        ? 200
        : allowsMate
          ? 150
          : missesMate
            ? 100
            : Math.min(loss, 99);
    if (rank > bestRank) {
      bestRank = rank;
      best = { before, after, loss, missesMate, allowsMate };
    }
  }
  return best;
}
