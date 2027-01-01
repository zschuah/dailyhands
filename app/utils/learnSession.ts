import { AVAILABLE_TAGS, SIGN_LIST } from "~/utils/signList";
import type { SignProps } from "~/utils/types";

const SESSION_SIZE = 10;
const OPTION_COUNT = 4;
export const PRACTICE_UNLOCK_COUNT = 10;

export const LEARN_UNITS_PATH = "/learn";
export const LEARN_TOPICS_PATH = "/learn?tab=topics";

// Anything learnable as a session: a Unit or a Topic
export type Group = {
  words: SignProps[];
};

export type Unit = Group & {
  number: number;
  lesson: string;
};

export type Topic = Group & {
  tag: string;
  name: string;
};

// Fisher-Yates shuffle
export const shuffle = <T>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

export const getUnlockedSigns = (learnedIds: string[]): SignProps[] => {
  const unlocked = new Set(learnedIds);
  return SIGN_LIST.filter((sign) => unlocked.has(sign.id));
};

export const getUnlockedIds = (learnedIds: string[]): Set<string> => {
  return new Set(getUnlockedSigns(learnedIds).map((sign) => sign.id));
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

export const getUnitByNumber = (unitNumber: number): Unit | undefined => {
  return UNITS.find((unit) => unit.number === unitNumber);
};

// One Topic per distinct tag, named after it with a capital
export const TOPICS: Topic[] = AVAILABLE_TAGS.map((tag) => ({
  tag,
  name: tag[0].toUpperCase() + tag.slice(1),
  words: SIGN_LIST.filter((sign) => sign.tags?.includes(tag)),
}));

export const getTopicByTag = (tag: string): Topic | undefined => {
  return TOPICS.find((topic) => topic.tag === tag);
};

export const getLearnedCount = (
  group: Group,
  learnedIds: Set<string>,
): number => group.words.filter((word) => learnedIds.has(word.id)).length;

export const getUpcomingUnit = (learnedIds: string[]): Unit | null => {
  const learned = new Set(learnedIds);
  return (
    UNITS.find((unit) =>
      unit.words.some((word) => !learned.has(word.id)),
    ) ?? null
  );
};

export const getGroupSession = (
  group: Group,
  learnedIds: string[],
): SignProps[] => {
  const learned = new Set(learnedIds);
  return group.words
    .filter((sign) => !learned.has(sign.id))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, SESSION_SIZE);
};

export const getOptions = (
  answer: SignProps,
  pool: SignProps[],
): SignProps[] => {
  const distractors = pool.filter(
    (sign) =>
      sign.id !== answer.id &&
      sign.images.imageAnimated !== answer.images.imageAnimated,
  );

  return shuffle([answer, ...shuffle(distractors).slice(0, OPTION_COUNT - 1)]);
};
