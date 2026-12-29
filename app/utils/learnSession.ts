import { SIGN_LIST } from "~/utils/signList";
import type { SignProps } from "~/utils/types";

const STARTER_LESSONS = ["L1L3", "L1L4", "L1L5"];
const SESSION_SIZE = 10;
const OPTION_COUNT = 4;

export type Unit = {
  number: number;
  lesson: string;
  words: SignProps[];
};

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

const parseLesson = (lesson: string): [number, number] => {
  const match = /^L(\d+)L(\d+)$/.exec(lesson);
  return match ? [Number(match[1]), Number(match[2])] : [99, 99];
};

const compareLessons = (a: string, b: string) => {
  const [levelA, lessonA] = parseLesson(a);
  const [levelB, lessonB] = parseLesson(b);
  return levelA - levelB || lessonA - lessonB;
};

// One Unit per distinct lesson label, numbered in curriculum order
export const UNITS: Unit[] = Array.from(
  SIGN_LIST.reduce((map, sign) => {
    const words = map.get(sign.lesson);
    if (words) {
      words.push(sign);
    } else {
      map.set(sign.lesson, [sign]);
    }
    return map;
  }, new Map<string, SignProps[]>()),
)
  .sort(([lessonA], [lessonB]) => compareLessons(lessonA, lessonB))
  .map(([lesson, words], index) => ({
    number: index + 1,
    lesson,
    words,
  }));

export const getUnitByNumber = (unitNumber: number): Unit | undefined =>
  UNITS.find((unit) => unit.number === unitNumber);

const getLearnablePool = (learnedIds: string[]): SignProps[] => {
  const learned = new Set(learnedIds);
  return SIGN_LIST.filter(
    (sign) =>
      !STARTER_LESSONS.includes(sign.lesson) && !learned.has(sign.id),
  );
};

const getUpcomingLesson = (learnedIds: string[]): string | null => {
  const lessons = Array.from(
    new Set(getLearnablePool(learnedIds).map((sign) => sign.lesson)),
  );
  lessons.sort(compareLessons);
  return lessons[0] ?? null;
};

export const getUpcomingUnit = (learnedIds: string[]): Unit | null => {
  const lesson = getUpcomingLesson(learnedIds);
  if (!lesson) return null;
  return UNITS.find((unit) => unit.lesson === lesson) ?? null;
};

export const getUnitSession = (
  unit: Unit,
  learnedIds: string[],
): SignProps[] => {
  const learned = new Set(learnedIds);
  return unit.words
    .filter(
      (sign) =>
        !STARTER_LESSONS.includes(sign.lesson) && !learned.has(sign.id),
    )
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
