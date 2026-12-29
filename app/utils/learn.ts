import { SIGN_LIST } from "~/utils/signList";
import type { SignProps } from "~/utils/types";

export const PHASE_ONE_LESSON = "L1L6";
const STARTER_LESSONS = ["L1L3", "L1L4", "L1L5"];
const SESSION_SIZE = 10;
const OPTION_COUNT = 4;

// shortcut: Phase 1 unlocked count = starter set only; Phase 2 adds learnedIds from localStorage
export const getStarterSet = (): SignProps[] =>
  SIGN_LIST.filter((sign) => STARTER_LESSONS.includes(sign.lesson));

export const shuffle = <T,>(items: T[]): T[] =>
  [...items].sort(() => Math.random() - 0.5);

/**
 * Phase 1 session source: first 10 alphabetical L1L6 words.
 * Replaced by the upcoming-lesson source in Phase 2.
 */
export const getLearnSession = (): SignProps[] =>
  SIGN_LIST.filter((sign) => sign.lesson === PHASE_ONE_LESSON)
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, SESSION_SIZE);

export const getLessonPool = (lesson: string): SignProps[] =>
  SIGN_LIST.filter((sign) => sign.lesson === lesson);

export const getOptions = (
  answer: SignProps,
  pool: SignProps[],
): SignProps[] => {
  const distractors = pool.filter(
    (sign) =>
      sign.id !== answer.id &&
      sign.images.imageAnimated !== answer.images.imageAnimated,
  );

  const picked: SignProps[] = [];
  while (picked.length < OPTION_COUNT - 1 && distractors.length > 0) {
    const index = Math.floor(Math.random() * distractors.length);
    picked.push(distractors[index]);
    distractors.splice(index, 1);
  }

  return shuffle([answer, ...picked]);
};
