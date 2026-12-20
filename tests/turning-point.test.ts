import { describe, expect, it } from "vitest";
import { DEFAULT_POSITION } from "@/engine/chess/rules";
import { reviewPoint, type ReviewPoint } from "@/services/games/review";
import { findTurningPoint } from "@/services/games/turning-point";

function point(
  ply: number,
  score: number,
  patch: Partial<ReviewPoint> = {},
): ReviewPoint {
  return {
    ply,
    score,
    san: "a3",
    suggested: "e4",
    pv: ["e4"],
    depth: 2,
    turn: ply % 2 === 0 ? "w" : "b",
    nodes: 100,
    timeMs: 10,
    alternatives: [],
    ...patch,
  };
}

describe("turning-point review", () => {
  it("ranks a drop for Black from Black's perspective", () => {
    const points = [point(0, 0), point(1, -1), point(2, 3), point(3, 2)];
    expect(findTurningPoint(points)).toMatchObject({
      before: { ply: 1 },
      loss: 4,
    });
  });

  it("skips gaps, shallow timeouts, motor's own move and tiny swings", () => {
    expect(findTurningPoint([point(0, 0), point(3, -4)])).toBeNull();
    expect(
      findTurningPoint([point(0, 0), point(1, -4, { depth: 0 })]),
    ).toBeNull();
    expect(
      findTurningPoint([point(0, 0, { san: "e4" }), point(1, -4)]),
    ).toBeNull();
    expect(findTurningPoint([point(0, 0), point(1, -0.3)])).toBeNull();
  });

  it("picks the move allowing mate, not its forced conclusion", () => {
    const pgn = "1. f3 e5 2. g4 Qh4# 0-1";
    const points = Array.from({ length: 5 }, (_, ply) =>
      reviewPoint(DEFAULT_POSITION, pgn, ply),
    );
    const moment = findTurningPoint(points);
    expect(moment).toMatchObject({
      before: { ply: 2, san: "g4", turn: "w" },
      after: { suggested: "Qh4#" },
      allowsMate: true,
    });
    expect(moment?.before.suggested).not.toBe("g4");
  });

  it("handles a forced mate before and after without calling it a new loss", () => {
    expect(
      findTurningPoint([
        point(0, -998),
        point(1, -1000, { depth: 0, terminal: "Xeque-mate" }),
      ]),
    ).toBeNull();
  });
});
