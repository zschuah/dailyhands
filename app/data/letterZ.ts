import { generateId, getImages } from "~/utils/helpers";
import type { SignProps } from "~/utils/types";

export const letterZ: SignProps[] = [
  {
    id: generateId("Zebra Crossing"),
    name: "Zebra Crossing",
    lesson: "L2L8",
    images: getImages({ name: "zebra_crossing", formatStatic: "png" }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Zebra%20Crossing",
  },
  {
    id: generateId("Zero (Numeral)"),
    name: "Zero (Numeral)",
    lesson: "L1L99",
    images: getImages({ name: "zero", formatStatic: "png" }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Zero%20(Numeral)",
    tags: ["numeral"],
  },
  {
    id: generateId("Zip"),
    name: "Zip",
    lesson: "L2L3",
    images: getImages({
      name: "zip",
      formatStatic: "png",
      formatAnimated: "webp",
    }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Zip",
  },
  {
    id: generateId("Zodiac"),
    name: "Zodiac",
    lesson: "L3L8",
    images: getImages({
      name: "zodiac",
      formatStatic: "png",
      formatAnimated: "webp",
    }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Zodiac",
  },
  {
    id: generateId("Zookeeper (Job)"),
    name: "Zookeeper (Job)",
    lesson: "L2L10",
    images: getImages({ name: "zookeeper", formatStatic: "png" }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Zookeeper",
    tags: ["job"],
  },
];
