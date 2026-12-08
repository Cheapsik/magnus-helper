import { buildDiceBoxRollNotation } from "@/lib/diceBoxNotation";
import type { DiceRollResult } from "@/lib/diceNotation";
import { rollDie } from "@/lib/dice";

export const DICE_BOX_ROLL_TIMEOUT_MS = 20_000;

export type DicePresentation = {
  id: string;
  source: string;
  label: string;
  formula?: string;
  dice: DiceRollResult["dice"];
  result: string;
  summary?: string;
  context?: string;
};

const supported = new Set([4, 6, 8, 10, 12, 20, 100]);

export function presentationNotation(dice: DicePresentation["dice"]): string | null {
  const sides = dice[0]?.sides;
  if (!supported.has(sides) || dice.some((group) => group.sides !== sides)) return null;
  const faces = dice.flatMap((group) => group.results);
  // DiceBox groups percentile tens and units by type, so only one pair is used here.
  if (!faces.length || faces.length > 20 || (sides === 100 && faces.length > 1)) return null;
  if (faces.some((face) => !Number.isInteger(face) || face < 1 || face > sides)) return null;
  return buildDiceBoxRollNotation(faces.length, sides, faces).notation;
}

export function recordDice() {
  let count = 0;
  const dice: DicePresentation["dice"] = [];
  return {
    dice,
    roll(sides: number) {
      const face = rollDie(sides);
      if (count++ > 20) return face;
      const group = dice.at(-1);
      if (group?.sides === sides) group.results.push(face);
      else dice.push({ sides, results: [face] });
      return face;
    },
  };
}
