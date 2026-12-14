import { IconAnchor } from './icons';

/**
 * Measured anchors for the Envato iso icons the maps use. Only these
 * numbers are committed. The SVG art itself is licensed and never lives
 * in this repo (see the library README).
 *
 * Measured from each shadow SVG with the pattern fill removed: bbox from
 * the alpha channel, cx = (l + r) / 2, cy = b - 0.289 * (r - l), which is
 * the center of the isometric footprint.
 */
export const ISO_ICON_ANCHORS: Readonly<Record<string, IconAnchor>> = {
  'education-laptop-front': { cx: 0.434, cy: 0.659, bbox: { l: 0, r: 0.8675, t: 0.07, b: 0.91 } },
  'security-46': { cx: 0.496, cy: 0.716, bbox: { l: 0.01, r: 0.9825, t: 0, b: 0.9975 } },
  'programming-15': { cx: 0.457, cy: 0.735, bbox: { l: 0.0025, r: 0.9125, t: 0, b: 0.9975 } },
  'programming-17': { cx: 0.357, cy: 0.676, bbox: { l: 0, r: 0.715, t: 0.0125, b: 0.8825 } },
  'security-26': { cx: 0.399, cy: 0.697, bbox: { l: 0, r: 0.7975, t: 0.07, b: 0.9275 } },
  'ml-ai-chip': { cx: 0.469, cy: 0.721, bbox: { l: 0, r: 0.938, t: 0, b: 0.992 } },
  'tech-23': { cx: 0.482, cy: 0.756, bbox: { l: 0.1775, r: 0.7875, t: 0, b: 0.9325 } },
  'security-50': { cx: 0.375, cy: 0.678, bbox: { l: 0, r: 0.75, t: 0.1025, b: 0.895 } },
  'startup-48': { cx: 0.35, cy: 0.603, bbox: { l: 0, r: 0.7, t: 0.09, b: 0.805 } },
  'security-20': { cx: 0.431, cy: 0.623, bbox: { l: 0, r: 0.8625, t: 0.1175, b: 0.8725 } },
  'programming-03': { cx: 0.48, cy: 0.636, bbox: { l: 0, r: 0.961, t: 0, b: 0.914 } },
  'programming-20': { cx: 0.5, cy: 0.664, bbox: { l: 0, r: 1, t: 0, b: 0.953 } },
  'programming-24': { cx: 0.5, cy: 0.656, bbox: { l: 0, r: 1, t: 0, b: 0.945 } },
  'programming-26': { cx: 0.445, cy: 0.743, bbox: { l: 0, r: 0.891, t: 0, b: 1 } },
  'programming-28': { cx: 0.344, cy: 0.786, bbox: { l: 0, r: 0.688, t: 0, b: 0.984 } },
  'programming-37': { cx: 0.492, cy: 0.684, bbox: { l: 0, r: 0.984, t: 0, b: 0.969 } },
  'programming-38': { cx: 0.449, cy: 0.693, bbox: { l: 0, r: 0.898, t: 0, b: 0.953 } },
  'programming-46': { cx: 0.402, cy: 0.655, bbox: { l: 0, r: 0.805, t: 0.1075, b: 0.8875 } },
  'tech-50': { cx: 0.4, cy: 0.723, bbox: { l: 0.05, r: 0.75, t: 0, b: 0.925 } },
  'ml-document-search': { cx: 0.381, cy: 0.784, bbox: { l: 0.0675, r: 0.695, t: 0.0075, b: 0.965 } },
  'programming-19': { cx: 0.484, cy: 0.642, bbox: { l: 0, r: 0.969, t: 0, b: 0.922 } },
  'tech-29': { cx: 0.431, cy: 0.646, bbox: { l: 0, r: 0.8625, t: 0.0525, b: 0.895 } },
};
