"use client";
import { useEffect, useRef, useState } from "react";
import type { ReviewPoint } from "@/services/games/review";
import { findTurningPoint } from "@/services/games/turning-point";
import { TurningPointPractice } from "./turning-point";
const formatScore = (score: number) =>
  Math.abs(score) >= 990
    ? `Mate · ${score > 0 ? "brancas" : "pretas"}`
    : `${score.toFixed(2)} peões`;
const formatDelta = (delta: number) =>
  Math.abs(delta) >= 990 ? "mate" : delta.toFixed(2);
export function GameReview({
  initialFen,
  pgn,
  onNavigate,
  disabled,
}: {
  initialFen: string;
  pgn: string;
  onNavigate: (ply: number) => void;
  disabled: boolean;
}) {
  const worker = useRef<Worker | null>(null);
  const [points, setPoints] = useState<ReviewPoint[]>([]),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [finished, setFinished] = useState(false);
  useEffect(
    () => () => {
      worker.current?.terminate();
      worker.current = null;
    },
    [initialFen, pgn],
  );
  const run = () => {
    worker.current?.terminate();
    setPoints([]);
    setFinished(false);
    setBusy(true);
    setMessage("Analisando posições comparáveis…");
    let next: Worker;
    try {
      next = new Worker(
        new URL("../workers/review.worker.ts", import.meta.url),
      );
    } catch {
      worker.current = null;
      setBusy(false);
      setMessage("A análise local não está disponível neste navegador.");
      return;
    }
    worker.current = next;
    next.onmessage = (
      event: MessageEvent<{
        point?: ReviewPoint;
        total?: number;
        done?: boolean;
        error?: string;
      }>,
    ) => {
      if (worker.current !== next) return;
      if (event.data.point) {
        const point = event.data.point;
        setPoints((old) => [...old, point]);
        setMessage(`${point.ply + 1}/${event.data.total} posições calculadas.`);
      }
      if (event.data.done || event.data.error) {
        setBusy(false);
        setFinished(Boolean(event.data.done));
        setMessage(event.data.error ?? "Revisão concluída.");
        next.terminate();
        worker.current = null;
      }
    };
    next.onerror = () => {
      if (worker.current !== next) return;
      next.terminate();
      worker.current = null;
      setBusy(false);
      setMessage("Não foi possível concluir a revisão.");
    };
    next.postMessage({ initialFen, pgn });
  };
  const turningPoint = finished ? findTurningPoint(points) : null;
  const biggest = points
    .slice(1)
    .map((point, i) => ({ point, delta: point.score - points[i].score }))
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 5);
  return (
    <section className="panel review-analysis">
      <h2 className="section-title">Onde a partida virou?</h2>
      <p className="description">
        Volte a uma decisão importante e experimente outro lance. A análise é
        local e indicativa: busca principal de até duas meias-jogadas, com
        orçamento de 150 ms por posição.
      </p>
      <button disabled={busy || disabled || !pgn} onClick={run}>
        {finished ? "Recalcular revisão" : "Calcular revisão"}
      </button>
      {busy && (
        <button
          onClick={() => {
            worker.current?.terminate();
            worker.current = null;
            setBusy(false);
            setMessage("Revisão cancelada; posições calculadas preservadas.");
          }}
        >
          Cancelar revisão
        </button>
      )}
      {disabled && !busy && (
        <p className="description">Pause ou termine a partida para analisar.</p>
      )}
      <p role="status" className="description">
        {message}
      </p>
      {turningPoint && (
        <TurningPointPractice
          moment={turningPoint}
          initialFen={initialFen}
          pgn={pgn}
          onNavigate={onNavigate}
        />
      )}
      {finished && !turningPoint && (
        <p className="description">
          O motor não encontrou uma virada clara nas posições que conseguiu
          comparar. Você ainda pode explorar a revisão abaixo.
        </p>
      )}
      {points.length > 0 && (
        <details className="review-technical">
          <summary>Ver gráfico e análise completa</summary>
          <svg
            className="chart"
            viewBox="0 0 600 140"
            role="img"
            aria-label="Avaliação por posição, em peões, perspectiva das brancas"
          >
            <path d="M0 70H600" stroke="#677572" />
            <polyline
              fill="none"
              stroke="#c5a56f"
              strokeWidth="2"
              points={points
                .map(
                  (p, i) =>
                    `${(i / Math.max(1, points.length - 1)) * 600},${70 - Math.max(-8, Math.min(8, p.score)) * 7}`,
                )
                .join(" ")}
            />
          </svg>
          <p className="description">
            O gráfico limita a escala visual a ±8 peões; os valores completos
            aparecem abaixo.
          </p>
          <div className="review-points">
            {biggest.map(({ point, delta }) => (
              <button key={point.ply} onClick={() => onNavigate(point.ply)}>
                {point.ply}ª meia-jogada · Δ {formatDelta(delta)} ·{" "}
                {formatScore(point.score)}
              </button>
            ))}
          </div>
          <details>
            <summary>Jogada feita, sugestão e linhas calculadas</summary>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Posição</th>
                    <th>Feita</th>
                    <th>Sugerida</th>
                    <th>Brancas</th>
                    <th>Linha / alternativas</th>
                  </tr>
                </thead>
                <tbody>
                  {points.map((p) => (
                    <tr key={p.ply}>
                      <td>
                        <button onClick={() => onNavigate(p.ply)}>
                          {p.ply}
                        </button>
                      </td>
                      <td>{p.san ?? "Final"}</td>
                      <td>{p.suggested ?? "—"}</td>
                      <td>{formatScore(p.score)}</td>
                      <td>
                        {p.pv.join(" · ")}
                        <br />
                        {p.alternatives.map((a) => a.san).join(" / ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </details>
      )}
    </section>
  );
}
