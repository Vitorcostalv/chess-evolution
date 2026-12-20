"use client";

import { useMemo, useState } from "react";
import { Chess, type Move, type Square } from "chess.js";
import { Board2D } from "./board-2d";
import { replayPosition } from "@/services/games/presentation";
import type { TurningPoint } from "@/services/games/turning-point";
import { usePreferences } from "@/stores/preferences";

export function TurningPointPractice({
  moment,
  initialFen,
  pgn,
  onNavigate,
}: {
  moment: TurningPoint;
  initialFen: string;
  pgn: string;
  onNavigate: (ply: number) => void;
}) {
  const appearance = usePreferences((s) => s.value.appearance);
  const { before, after } = moment;
  const position = useMemo(
    () => new Chess(replayPosition(initialFen, pgn, before.ply).fen),
    [initialFen, pgn, before.ply],
  );
  const side = position.turn() === "w" ? "Brancas" : "Pretas";
  const number = position.moveNumber();
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<Move[]>([]);
  const [attempt, setAttempt] = useState<Move | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [view, setView] = useState<"attempt" | "recorded" | "suggested">(
    "attempt",
  );
  const legal = selected
    ? position.moves({ square: selected, verbose: true })
    : [];
  const choices = useMemo(() => position.moves({ verbose: true }), [position]);
  const displayedMove =
    view === "attempt"
      ? attempt
      : choices.find(
          (move) =>
            move.san === (view === "recorded" ? before.san : before.suggested),
        );
  const displayed = displayedMove ? new Chess(displayedMove.after) : position;
  const king = displayed.isCheck()
    ? displayed
        .board()
        .flat()
        .find((p) => p?.type === "k" && p.color === displayed.turn())?.square
    : undefined;
  const choose = (move: Move) => {
    setAttempt(move);
    setSelected(null);
    setPromotion([]);
  };
  const reset = () => {
    setAttempt(null);
    setSelected(null);
    setPromotion([]);
    setRevealed(false);
    setView("attempt");
  };
  const select = (square: Square) => {
    if (attempt || revealed || promotion.length) return;
    const candidates = legal.filter((move) => move.to === square);
    if (candidates.length > 1) setPromotion(candidates);
    else if (candidates[0]) choose(candidates[0]);
    else
      setSelected(
        selected !== square && position.get(square)?.color === position.turn()
          ? square
          : null,
      );
  };
  const reason =
    moment.missesMate && moment.allowsMate
      ? "Havia um caminho para dar mate, mas o lance da partida deixou um mate para o outro lado."
      : moment.allowsMate
        ? "Depois do lance da partida, o motor encontrou um caminho para o adversário dar mate."
        : moment.missesMate
          ? "O motor encontrou um caminho para dar mate que o lance da partida deixou escapar."
          : `O lance da partida perdeu cerca de ${moment.loss.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} peões de vantagem na avaliação do motor. Isso não significa que peças foram capturadas.`;

  return (
    <section className="turning-point" aria-label="Treino do lance decisivo">
      <div className="turning-board">
        <Board2D
          fen={displayed.fen()}
          selected={selected}
          legal={[...new Set(legal.map((move) => move.to))]}
          onSelect={select}
          flipped={position.turn() === "b"}
          appearance={appearance}
          check={king}
          last={displayedMove ? [displayedMove.from, displayedMove.to] : []}
        />
      </div>
      <div className="turning-coach">
        <p className="eyebrow">
          LANCE {number} · {side.toUpperCase()}
        </p>
        <h3 className="section-title">O que você jogaria?</h3>
        <p className="description">
          Você está na posição anterior à maior oportunidade que o motor
          encontrou. Teste um lance sem mudar a partida original.
        </p>
        {promotion.length > 0 && (
          <div
            className="turning-actions"
            role="group"
            aria-label="Escolher promoção"
          >
            {promotion.map((move) => (
              <button key={move.san} onClick={() => choose(move)}>
                {
                  {
                    q: "Dama",
                    r: "Torre",
                    b: "Bispo",
                    n: "Cavalo",
                    p: "Peão",
                    k: "Rei",
                  }[move.promotion!]
                }
              </button>
            ))}
            <button onClick={() => setPromotion([])}>Cancelar promoção</button>
          </div>
        )}
        {attempt && (
          <p role="status">
            Seu lance: <strong>{attempt.san}</strong>
          </p>
        )}
        {!revealed ? (
          <div className="turning-actions">
            {attempt && <button onClick={reset}>Refazer tentativa</button>}
            <button
              onClick={() => {
                setPromotion([]);
                setSelected(null);
                setRevealed(true);
              }}
            >
              {attempt ? "Comparar com a partida" : "Revelar sem tentar"}
            </button>
          </div>
        ) : (
          <div className="turning-explanation">
            <dl>
              <div>
                <dt>Na partida</dt>
                <dd>{before.san}</dd>
              </div>
              <div>
                <dt>Sugestão do motor</dt>
                <dd>{before.suggested}</dd>
              </div>
            </dl>
            <p>{reason}</p>
            {before.pv.length > 1 && (
              <p className="description">
                Linha sugerida: {before.pv.join(" · ")}
              </p>
            )}
            {after.suggested && (
              <p className="description">
                Resposta depois de {before.san}: {after.suggested}.
              </p>
            )}
            {attempt?.san === before.suggested && (
              <p>Seu lance coincide com a sugestão do motor.</p>
            )}
            <div
              className="turning-actions"
              role="group"
              aria-label="Comparar posições no tabuleiro"
            >
              {attempt && (
                <button
                  aria-pressed={view === "attempt"}
                  onClick={() => setView("attempt")}
                >
                  Seu lance
                </button>
              )}
              <button
                aria-pressed={view === "recorded"}
                onClick={() => setView("recorded")}
              >
                Na partida
              </button>
              <button
                aria-pressed={view === "suggested"}
                onClick={() => setView("suggested")}
              >
                Sugestão
              </button>
            </div>
            <div className="turning-actions">
              <button onClick={reset}>Tentar de novo</button>
              <button onClick={() => onNavigate(after.ply)}>
                Ver no replay da arena
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
