import { test, expect } from "@playwright/test";

test("mobile replay lets the player try a move before revealing the turning point", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/settings");
  await page
    .getByRole("combobox", { name: "Modo do tabuleiro", exact: true })
    .selectOption("2d");
  await page.goto("/games");
  await page
    .getByRole("textbox", { name: "Texto PGN" })
    .fill('[Event "Mate do louco"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1');
  await page.getByRole("button", { name: "Validar e importar" }).click();
  await page.getByRole("button", { name: "Revisar Mate do louco" }).click();
  await page
    .getByRole("button", { name: "Calcular revisão", exact: true })
    .click();
  const exercise = page.getByRole("region", {
    name: "Treino do lance decisivo",
  });
  await expect(exercise).toContainText("LANCE 2 · BRANCAS");
  const card = (await exercise.boundingBox())!;
  const board = (await exercise
    .getByRole("group", { name: "Tabuleiro de xadrez acessivel" })
    .boundingBox())!;
  expect(board.y).toBeGreaterThan(card.y);
  expect(board.x + board.width).toBeLessThanOrEqual(card.x + card.width);
  await expect(exercise.getByText("Sugestão do motor")).toHaveCount(0);
  await exercise
    .getByRole("button", { name: "g2 branca p", exact: true })
    .click();
  await exercise.getByRole("button", { name: "g3 vazia", exact: true }).click();
  await expect(exercise.getByRole("status")).toContainText("g3");
  await expect(
    exercise.getByRole("button", { name: "g3 branca p", exact: true }),
  ).toBeVisible();
  await exercise
    .getByRole("button", { name: "Comparar com a partida" })
    .click();
  await expect(exercise).toContainText("Qh4#");
  await exercise.screenshot({ path: "test-results/turning-point-mobile.png" });
  await exercise
    .getByRole("button", { name: "Na partida", exact: true })
    .click();
  await expect(
    exercise.getByRole("button", { name: "g4 branca p", exact: true }),
  ).toBeVisible();
  await exercise.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(exercise.getByText("Sugestão do motor")).toHaveCount(0);
  await exercise.getByRole("button", { name: "Revelar sem tentar" }).click();
  await exercise
    .getByRole("button", { name: "Ver no replay da arena" })
    .click();
  await expect(page.locator(".board-top")).toContainText("Revisão · 3/4");
  await page.getByRole("button", { name: "Sair da revisão" }).click();
  await expect(page.locator(".result-banner")).toContainText("0-1");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
