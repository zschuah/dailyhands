import { generateId, getImages } from "~/utils/helpers";
import type { SignProps } from "~/utils/types";

export const letterU: SignProps[] = [
  {
    id: generateId("Ugly"),
    name: "Ugly",
    lesson: "L2L8",
    images: getImages({ name: "ugly", formatStatic: "png" }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Ugly",
  },
  {
    id: generateId("Umbrella"),
    name: "Umbrella",
    lesson: "L2L3",
    images: getImages({ name: "umbrella", formatStatic: "png" }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Umbrella",
  },
  {
    id: generateId("Uncle"),
    name: "Uncle",
    lesson: "L2L2",
    images: getImages({ name: "uncle", formatStatic: "jpg" }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Uncle",
  },
  {
    id: generateId("Under"),
    name: "Under",
    lesson: "L1L99",
    images: getImages({
      name: "under",
      formatStatic: "jpg",
      formatAnimated: "webp",
    }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Under",
  },
  {
    id: generateId("Understand"),
    name: "Understand",
    lesson: "L1L99",
    images: getImages({ name: "understand", formatStatic: "jpg" }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Understand",
  },
  {
    id: generateId("Underwear"),
    name: "Underwear",
    lesson: "L2L3",
    images: getImages({ name: "underwear", formatStatic: "png" }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Underwear",
  },
  {
    id: generateId("Uniform"),
    name: "Uniform",
    lesson: "L2L99",
    images: getImages({
      name: "uniform",
      formatStatic: "jpg",
      formatAnimated: "webp",
    }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Uniform",
  },
  {
    id: generateId("Unite"),
    name: "Unite",
    lesson: "L2L2",
    images: getImages({ name: "unite", formatStatic: "png" }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Unite",
  },
  {
    id: generateId("Universal Studios Singapore (Place)"),
    name: "Universal Studios Singapore (Place)",
    lesson: "L3L4",
    images: getImages({
      name: "universal_studios_singapore",
      formatStatic: "png",
      formatAnimated: "webp",
    }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Universal%20Studios%20Singapore%20(place)",
    tags: ["place"],
  },
  {
    id: generateId("Until"),
    name: "Until",
    lesson: "L1L99",
    images: getImages({
      name: "until",
      formatStatic: "jpg",
      formatAnimated: "webp",
    }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Until",
  },
  {
    id: generateId("Urinate"),
    name: "Urinate",
    lesson: "L3L2",
    images: getImages({
      name: "urine",
      formatStatic: "png",
      formatAnimated: "webp",
    }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Urinate",
  },
  {
    id: generateId("Urine"),
    name: "Urine",
    lesson: "L3L2",
    images: getImages({
      name: "urine",
      formatStatic: "png",
      formatAnimated: "webp",
    }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Urine",
  },
  {
    id: generateId("Use"),
    name: "Use",
    lesson: "L1L99",
    images: getImages({
      name: "use",
      formatStatic: "jpg",
      formatAnimated: "webp",
    }),
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Use",
  },
];
