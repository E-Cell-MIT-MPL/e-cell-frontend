import type { MesOpeningEdition } from "@/components/mes/opening/mesOpeningFilm";

/**
 * Photos for the MES page opening film ("MES 01 → X"). One entry per
 * edition; the last one is the 10th edition, shown as the X motif while its
 * photo fills the MES letters. All photos are from MES 2026.
 *
 *   focus     [x, y] point of the photo (0–1) centred in the MES letters
 *   zoom      how far to zoom in for MES (1 = just covers the letters)
 *   numFocus  [x, y] point centred in the number (defaults to focus)
 *   numZoom   zoom for the number (higher = tighter detail)
 */
const photo = (n: number) =>
  `/mes/opening/edition-${String(n).padStart(2, "0")}.webp`;

export const mesOpeningEditions: MesOpeningEdition[] = [
  {
    label: "01",
    photo: photo(1),
    focus: [0.5, 0.36],
    zoom: 1.05,
    numFocus: [0.5, 0.34],
    numZoom: 1.7,
  },
  {
    label: "02",
    photo: photo(2),
    focus: [0.52, 0.42],
    zoom: 1.1,
    numFocus: [0.62, 0.5],
    numZoom: 1.8,
  },
  {
    label: "03",
    photo: photo(3),
    focus: [0.5, 0.55],
    zoom: 1.05,
    numFocus: [0.45, 0.58],
    numZoom: 1.6,
  },
  {
    label: "04",
    photo: photo(4),
    focus: [0.5, 0.52],
    zoom: 1.1,
    numFocus: [0.42, 0.72],
    numZoom: 1.9,
  },
  {
    label: "05",
    photo: photo(5),
    focus: [0.45, 0.36],
    zoom: 1.1,
    numFocus: [0.43, 0.3],
    numZoom: 2,
  },
  {
    label: "06",
    photo: photo(6),
    focus: [0.56, 0.46],
    zoom: 1.1,
    numFocus: [0.6, 0.46],
    numZoom: 1.9,
  },
  {
    label: "07",
    photo: photo(7),
    focus: [0.5, 0.6],
    zoom: 1.1,
    numFocus: [0.42, 0.66],
    numZoom: 1.8,
  },
  {
    label: "08",
    photo: photo(8),
    focus: [0.5, 0.55],
    zoom: 1.1,
    numFocus: [0.5, 0.62],
    numZoom: 1.7,
  },
  {
    label: "09",
    photo: photo(9),
    focus: [0.5, 0.66],
    zoom: 1.1,
    numFocus: [0.5, 0.7],
    numZoom: 1.8,
  },
  { label: "X", photo: photo(10), focus: [0.55, 0.55], zoom: 1.05 },
];
