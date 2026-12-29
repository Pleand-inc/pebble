const nameSpace = "http://www.w3.org/2000/svg";

const drawings = {
  message: [
    "M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719",
  ],
  page: [
    "M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z",
    "M7 11h10",
    "M7 15h6",
    "M7 7h8",
  ],
  eye: [
    "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",
    "M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0",
  ],
  back: [
    "M9 14 4 9l5-5",
    "M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11",
  ],
  merge: [
    "M8 6a3 3 0 1 1-6 0a3 3 0 1 1 6 0",
    "M5 9v12",
    "M22 18a3 3 0 1 1-6 0a3 3 0 1 1 6 0",
    "m15 9-3-3 3-3",
    "M12 6h5a2 2 0 0 1 2 2v7",
  ],
} as const;

export type NameOfAnIcon = keyof typeof drawings;

export function iconOf(name: NameOfAnIcon) {
  const drawing = document.createElementNS(nameSpace, "svg");
  drawing.setAttribute("viewBox", "0 0 24 24");
  drawing.setAttribute("aria-hidden", "true");
  drawing.append(
    ...drawings[name].map((way) => {
      const path = document.createElementNS(nameSpace, "path");
      path.setAttribute("d", way);
      return path;
    }),
  );
  return drawing;
}
