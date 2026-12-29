import { SIGN_LIST } from "~/utils/signList";
import type { SignProps } from "~/utils/types";

const STARTER_LESSONS = ["L1L3", "L1L4", "L1L5"];
const SESSION_SIZE = 10;
const OPTION_COUNT = 4;

// Fisher-Yates shuffle
export const shuffle = <T,>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

export const getUnlockedSet = (learnedIds: string[]): SignProps[] => {
  const learned = new Set(learnedIds);
  return SIGN_LIST.filter(
    (sign) =>
      STARTER_LESSONS.includes(sign.lesson) || learned.has(sign.id),
  );
};

const getLearnablePool = (learnedIds: string[]): SignProps[] => {
  const learned = new Set(learnedIds);
  return SIGN_LIST.filter(
    (sign) =>
      !STARTER_LESSONS.includes(sign.lesson) && !learned.has(sign.id),
  );
};

const parseLesson = (lesson: string): [number, number] => {
  const match = /^L(\d+)L(\d+)$/.exec(lesson);
  return match ? [Number(match[1]), Number(match[2])] : [99, 99];
};

const getUpcomingLesson = (learnedIds: string[]): string | null => {
  const lessons = Array.from(
    new Set(getLearnablePool(learnedIds).map((sign) => sign.lesson)),
  );
  lessons.sort((a, b) => {
    const [levelA, lessonA] = parseLesson(a);
    const [levelB, lessonB] = parseLesson(b);
    return levelA - levelB || lessonA - lessonB;
  });
  return lessons[0] ?? null;
};

export const hasUnlearnt = (learnedIds: string[]): boolean =>
  getLearnablePool(learnedIds).length > 0;

export const getLearnSession = (learnedIds: string[]): SignProps[] => {
  const lesson = getUpcomingLesson(learnedIds);
  if (!lesson) return [];

  return getLearnablePool(learnedIds)
    .filter((sign) => sign.lesson === lesson)
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, SESSION_SIZE);
};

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

  return shuffle([
    answer,
    ...shuffle(distractors).slice(0, OPTION_COUNT - 1),
  ]);
};
