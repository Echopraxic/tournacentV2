// Design tokens: the app's source of truth for color, type and spacing.
// web/app/globals.css holds the matching website values. Change both together.

export const tokens = {
  colors: {
    dark: {
      background:    '#0c1712',
      surface:       '#14241b',
      surfaceRaised: '#1e3529',
      border:        '#2f4a3b',
      borderStrong:  '#6f8d78',
      text:          '#f7f0d2',
      subtext:       '#a9bca3',
      primary:       '#b2cda0',
      onPrimary:     '#0f2a1b',
      primarySoft:   '#1b3225',
      // Gold means winning and money only. Use goldInk for gold text.
      gold:          '#efcb5c',
      onGold:        '#3a2c08',
      goldInk:       '#efcb5c',
      danger:        '#ff9a8a',
      onDanger:      '#0c1712',
      dangerSoft:    '#47251f',
    },
    light: {
      background:    '#f8f3df',
      surface:       '#fffcf0',
      surfaceRaised: '#efe8cb',
      border:        '#d8cfa9',
      borderStrong:  '#78835f',
      text:          '#173524',
      subtext:       '#51644c',
      primary:       '#1b5535',
      onPrimary:     '#fcf4ce',
      primarySoft:   '#e8f0da',
      gold:          '#efcb5c',
      onGold:        '#3a2c08',
      goldInk:       '#77590c',
      danger:        '#a3281f',
      onDanger:      '#fcf4ce',
      dangerSoft:    '#f7dfd3',
    },
  },
  task: {
    dark: {
      savings:      '#b9a6dc',
      no_spend:     '#c0cb6a',
      budget:       '#8fbbe0',
      tracking:     '#dda3d1',
      cooking:      '#d3a57c',
      subscription: '#e88b97',
      reading:      '#7fc79a',
      debt_payment: '#f09a5e',
      investment:   '#6fc4c4',
      negotiation:  '#a3aaf0',
      custom:       '#b4b7ab',
    },
    light: {
      savings:      '#6a5590',
      no_spend:     '#59650f',
      budget:       '#2f5f8a',
      tracking:     '#7c3f72',
      cooking:      '#7a4a22',
      subscription: '#8e2a3c',
      reading:      '#2e6b4a',
      debt_payment: '#a8460f',
      investment:   '#0d5f63',
      negotiation:  '#3b4391',
      custom:       '#5b5e55',
    },
  },
  // Fixed illustration colors, the same in both modes. For artwork and share images only.
  art: {
    forest: '#1b5535',
    ink:    '#173524',
    sage:   '#b2cda0',
    cream:  '#fcf4ce',
    gold:   '#efcb5c',
  },
  fonts: {
    // Screen and card titles, prize amounts, ranks and points. Never add a
    // fontWeight next to it: Android would swap in the system font.
    display: 'Aleo_800ExtraBold',
  },
  spacing: [4, 8, 12, 16, 20, 24, 32] as const,
  radius: {
    sm: 8,
    md: 16,
    lg: 24,
  },
} as const;

export type ColorMode = keyof typeof tokens.colors;
export type ThemeColors = { [K in keyof typeof tokens.colors.light]: string };
export type TaskColorKey = keyof typeof tokens.task.light;

export function getTaskTypeColor(type: string, mode: ColorMode): string {
  const colors: Record<string, string> = tokens.task[mode];
  const key = type === 'no_spend_declare' ? 'no_spend' : type;
  return colors[key] ?? colors.custom;
}
