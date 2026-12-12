import type { TextStyle } from 'react-native'

/**
 * Text and layout sizes of the TV frames (Figma, Apps / LockIn / TV 01-07, 1920x1080).
 * The design-system type scale stops at web sizes and the frames use no text styles,
 * so these values are read from the frames; components use them instead of literal numbers.
 */

// Android picks a custom font by family name, one file per weight (assets/fonts).
export const font = {
  regular: 'Figtree-Regular',
  semibold: 'Figtree-SemiBold',
} as const

const text = (family: string, fontSize: number, lineHeight: number, letterSpacing = 0): TextStyle => ({
  fontFamily: family,
  fontSize,
  lineHeight,
  letterSpacing,
})

export const tvText = {
  timer: text(font.semibold, 210, 220, -6),
  linkTitle: text(font.semibold, 96, 104, -3),
  taskTitle: text(font.semibold, 68, 78, -1),
  codeChar: text(font.semibold, 52, 62),
  codeDash: text(font.regular, 48, 58),
  title: text(font.semibold, 34, 41),
  lead: text(font.regular, 34, 46),
  trackTitle: text(font.semibold, 32, 38),
  phaseLabel: text(font.semibold, 30, 36, 10),
  body: text(font.regular, 30, 36),
  note: text(font.regular, 30, 40),
  stepNumber: text(font.semibold, 26, 31),
  stepHint: text(font.regular, 26, 31),
  chip: text(font.semibold, 24, 29),
  session: text(font.regular, 24, 29),
  eyebrow: text(font.semibold, 22, 26, 4),
  codeEyebrow: text(font.semibold, 22, 26, 5),
  hint: text(font.regular, 22, 26),
  key: text(font.semibold, 20, 24),
  trackEyebrow: text(font.semibold, 18, 22, 3),
} as const

export const tvLayout = {
  screenWidth: 1920,
  screenHeight: 1080,
  pagePaddingX: 96,
  pagePaddingTop: 64,
  markSize: 56,
  // top: the visible ring (box minus the glow margin) has equal space to the top bar (ends at 120) and to the key hints (978).
  ring: { box: 760, diameter: 680, stroke: 20, glowStroke: 44, knobRadius: 15, knobStroke: 6, top: 169, left: 140 },
  panel: { left: 1064, width: 760, gap: 28 },
  sessionBar: { width: 64, height: 10 },
  taskIcon: 26,
  nowPlaying: { height: 144, art: 88, artIcon: 40 },
  equalizer: { width: 64, height: 48, bar: 8, barHeights: [20, 40, 28, 46, 16], dot: 6 },
  hintsTop: 978,
  keyHeight: 38,
  keyPaddingX: 14,
  keyIcon: 20,
  chipIcon: 26,
  chipPaddingX: 22,
  link: { instructionsTop: 268, instructionsWidth: 860, card: { left: 1051, top: 212, width: 773 }, cardPaddingY: 56, step: 56 },
  qr: { box: 342, code: 280, padding: 28, radius: 19.6, stroke: 2.8 },
  codeBox: { width: 68, height: 88 },
  loader: 28,
  // Stub widths of the loading board and link screen, about the length of typical content.
  skeleton: { phaseLabel: 220, time: 520, detail: 360, eyebrow: 200, task: 600, session: 240, upNext: 420, codeChar: 32 },
  // Blurred background ellipses: the phase glow and the jade glow (board), the accent glow and the jade glow (link).
  glows: {
    boardPhase: { x: -260, y: -200, size: 1100, blur: 308 },
    boardJade: { x: 1240, y: 560, size: 900, blur: 252 },
    linkAccent: { x: 1000, y: 40, size: 1000, blur: 280 },
    linkJade: { x: -300, y: 500, size: 800, blur: 220 },
  },
} as const
