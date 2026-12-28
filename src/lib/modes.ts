import type { LearningMode } from "@/services/types";

export const learningModes: { id: LearningMode; label: string; placeholder: string }[] = [
  {
    id: "learn",
    label: "Learn a topic",
    placeholder: "Something you want to understand, in your own words",
  },
  {
    id: "homework",
    label: "Homework",
    placeholder: "Paste the problem and say where you’re stuck",
  },
  {
    id: "exam",
    label: "Exam prep",
    placeholder: "Name the exam and the topic you want to practice",
  },
];

export const modeLabel = (mode: LearningMode) =>
  learningModes.find((item) => item.id === mode)?.label ?? "Learn a topic";
