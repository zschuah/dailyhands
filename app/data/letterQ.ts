import { generateId, getImages } from "~/utils/helpers";
import type { SignProps } from "~/utils/types";

export const letterQ: SignProps[] = [
  {
    id: generateId("Quarrel"),
    name: "Quarrel",
    lesson: "L2L2",
    images: getImages({ name: "quarrel", formatStatic: "png" }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Quarrel",
  },
  {
    id: generateId("Queen"),
    name: "Queen",
    lesson: "L3L99",
    images: getImages({
      name: "queen",
      formatStatic: "jpg",
      formatAnimated: "webp",
    }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Queen",
  },
  {
    id: generateId("Queenstown (Place)"),
    name: "Queenstown (Place)",
    lesson: "L3L99",
    images: getImages({ name: "queenstown", formatStatic: "jpg" }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Queenstown%20(Place)",
    tags: ["place"],
  },
  {
    id: generateId("Question"),
    name: "Question",
    lesson: "L1L99",
    images: getImages({ name: "question", formatStatic: "jpg" }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Question",
  },
  {
    id: generateId("Quiet"),
    name: "Quiet",
    lesson: "L1L99",
    images: getImages({
      name: "quiet",
      formatStatic: "jpg",
      formatAnimated: "webp",
    }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Quiet",
  },
];
