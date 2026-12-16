import { RAW_LIST, SIGN_LIST } from "~/utils/signList";
import type { SignProps } from "~/utils/types";

/** Total user-facing Units, numbered 1–36 in Terrain order. */
export const UNIT_COUNT = 36;
const UNITS_PER_LEVEL = 12;

/**
 * Frozen first-letter ranges for split extra-word lessons. New words slot in
 * by their first letter; existing Unit assignments never move.
 */
const SPLIT_RANGES: Record<string, readonly (readonly [string, string])[]> = {
  L1L99: [["A", "B"], ["C", "F"], ["G", "Z"]],
  L2L99: [["A", "E"], ["F", "Z"]],
  L3L99: [["A", "D"], ["E", "Z"]],
};

const firstLetter = (name: string) => {
  const char = name.trim().charAt(0).toUpperCase();
  return /^[A-Z]$/.test(char) ? char : "A";
};

/** Units every user starts with unlocked (Units 1–2 = L1L3–L1L4). */
export const STARTER_UNITS: ReadonlySet<number> = new Set([1, 2]);

/** Internal teacher-facing lessons in curriculum order, including extras. */
const LESSON_ORDER = [
  ...Array.from({ length: 9 }, (_, i) => `L1L${i + 3}`),
  "L1L99",
  ...Array.from({ length: 10 }, (_, i) => `L2L${i + 1}`),
  "L2L99",
  ...Array.from({ length: 10 }, (_, i) => `L3L${i + 1}`),
  "L3L99",
];

export type UnitState = {
  /** Unit number 1–36. */
  unit: number;
  /** Display label, e.g. `Unit 4`. */
  label: string;
  /** Internal lesson this Unit's entries carry (e.g. `L1L6`, `L1L99`). */
  lesson: string;
  /** Bank entries belonging to this Unit (alphabetical for split lessons). */
  entries: SignProps[];
  count: number;
  /** Every learnable entry in this Unit is unlocked. */
  finished: boolean;
  /** Earliest Unit in Terrain order that still has locked entries. */
  current: boolean;
  /** Unlocked Unit: finished or the current in-progress Unit. */
  available: boolean;
  /** Grid position in the 6 × 6 Terrain, 0-based. */
  row: number;
  col: number;
  span: number;
  level: number;
};

const compareNames = (a: string, b: string) =>
  a.localeCompare(b, "en", { sensitivity: "base" }) ||
  a.localeCompare(b, "en");

const entriesByLesson = new Map<string, { sign: SignProps; index: number }[]>();
RAW_LIST.forEach((sign, index) => {
  const list = entriesByLesson.get(sign.lesson) ?? [];
  list.push({ sign, index });
  entriesByLesson.set(sign.lesson, list);
});

type UnitDef = { unit: number; lesson: string; entries: SignProps[] };

const buildUnitDefs = (): UnitDef[] => {
  const defs: UnitDef[] = [];
  let unit = 1;

  for (const level of [1, 2, 3]) {
    const levelLessons = LESSON_ORDER.filter(
      (lesson) => Number(lesson[1]) === level,
    );
    const named = levelLessons.filter(
      (lesson) => Number(lesson.slice(3)) !== 99,
    );
    const extra = levelLessons.find((lesson) => Number(lesson.slice(3)) === 99);

    for (const lesson of named) {
      const entries = (entriesByLesson.get(lesson) ?? []).map(({ sign }) => sign);
      defs.push({ unit: unit++, lesson, entries });
    }

    const remaining = UNITS_PER_LEVEL - named.length;
    if (!extra || remaining <= 0) continue;

    const ranges = SPLIT_RANGES[extra] ?? [];
    if (ranges.length !== remaining) {
      throw new Error(
        `${extra}: expected ${remaining} letter ranges, found ${ranges.length}`,
      );
    }

    const sorted = (entriesByLesson.get(extra) ?? [])
      .slice()
      .sort(
        (a, b) =>
          compareNames(a.sign.name, b.sign.name) || a.index - b.index,
      )
      .map(({ sign }) => sign);

    for (const [start, end] of ranges) {
      const entries = sorted.filter((sign) => {
        const letter = firstLetter(sign.name);
        return letter >= start && letter <= end;
      });
      defs.push({ unit: unit++, lesson: extra, entries });
    }
  }

  return defs;
};

const UNIT_DEFS = buildUnitDefs();
const LEARNABLE_IDS = new Set(SIGN_LIST.map((sign) => sign.id));

/**
 * Derive the Terrain state of every Unit.
 *
 * Starter Units 1–2 are always unlocked; other Units unlock through the
 * learned set (Phase 4). With no learned IDs, Units 1–2 are finished and
 * Unit 3 (L1L5) is the current Unit.
 */
export function getUnitStates(
  learnedIds: ReadonlySet<string> = new Set(),
): UnitState[] {
  const finishedByUnit = new Map<number, boolean>();
  for (const def of UNIT_DEFS) {
    const learnable = def.entries.filter((sign) => LEARNABLE_IDS.has(sign.id));
    finishedByUnit.set(
      def.unit,
      learnable.length > 0 &&
        learnable.every(
          (sign) => STARTER_UNITS.has(def.unit) || learnedIds.has(sign.id),
        ),
    );
  }

  const currentUnit =
    UNIT_DEFS.find((def) => !finishedByUnit.get(def.unit))?.unit ?? null;

  return UNIT_DEFS.map((def) => {
    const index = def.unit - 1;
    const finished = finishedByUnit.get(def.unit) ?? false;
    const current = def.unit === currentUnit;
    return {
      unit: def.unit,
      label: `Unit ${def.unit}`,
      lesson: def.lesson,
      entries: def.entries,
      count: def.entries.length,
      finished,
      current,
      available: finished || current,
      row: Math.floor(index / 6),
      col: index % 6,
      span: 1,
      level: Math.floor(index / UNITS_PER_LEVEL) + 1,
    };
  });
}

/**
 * Draw the words for a Unit's Learn session (and Belt preview): up to 5
 * distinct learnable entries, alphabetically sorted. In-progress Units draw
 * from their locked entries; when none are locked (completed Unit, re-learn)
 * draw from all learnable entries. `learnedIds` is empty in Phase 3 and filled
 * by Phase 4.
 */
export function pickSessionEntries(
  unit: UnitState,
  learnedIds: ReadonlySet<string> = new Set(),
  random: () => number = Math.random,
): SignProps[] {
  const learnable = unit.entries.filter((sign) => LEARNABLE_IDS.has(sign.id));
  const locked = learnable.filter(
    (sign) =>
      !(STARTER_UNITS.has(unit.unit) || learnedIds.has(sign.id)),
  );
  const pool = locked.length > 0 ? locked : learnable;
  const copy = pool.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy
    .slice(0, Math.min(5, copy.length))
    .sort((a, b) => compareNames(a.name, b.name));
}
