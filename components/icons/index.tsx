import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { PRESET_CHALLENGES } from '@/lib/presets';
import { ART, GLYPHS, GLYPH_INK } from './artwork';

export type ArtName = keyof typeof ART;
export type GlyphName = keyof typeof GLYPHS;

/**
 * Full-color artwork. Pick the drawing by size: `-lg` from 64, `badge-` from 48,
 * `-md` from 28 to 48. Decorative, so it is hidden from screen readers unless
 * `label` is set.
 */
export function Art({ name, size, label }: { name: ArtName; size: number; label?: string }) {
  return (
    <View
      style={{ width: size, height: size }}
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      accessibilityElementsHidden={!label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
    >
      <SvgXml xml={ART[name]} width={size} height={size} />
    </View>
  );
}

/** Single-ink 24px icon, tinted with a theme color. */
export function Glyph({ name, color, size = 24 }: { name: GlyphName; color: string; size?: number }) {
  const xml = useMemo(() => GLYPHS[name].split(GLYPH_INK).join(color), [name, color]);
  return <SvgXml xml={xml} width={size} height={size} />;
}

/** Turning coin for full-screen loading. Stays still when Reduce Motion is on. */
export function LoadingCoin({ size = 72 }: { size?: number }) {
  const reduceMotion = useReducedMotion();
  const turn = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    turn.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.linear }), -1);
    return () => cancelAnimation(turn);
  }, [reduceMotion, turn]);

  // Narrowing with a cosine reads as a spin, and the T is never shown mirrored
  const style = useAnimatedStyle(() => ({
    transform: [{ scaleX: Math.max(Math.abs(Math.cos(turn.value * Math.PI)), 0.06) }],
  }));

  return (
    <Animated.View style={style} accessible accessibilityRole="progressbar" accessibilityLabel="Loading">
      <Art name="splash-icon" size={size} />
    </Animated.View>
  );
}

const TASK_ART: Record<string, ArtName> = {
  savings: 'task-savings-md',
  no_spend: 'task-no-spend-md',
  no_spend_declare: 'task-no-spend-md',
  budget: 'task-budget-md',
  tracking: 'task-tracking-md',
  cooking: 'task-cooking-md',
  subscription: 'task-subscription-md',
  reading: 'task-reading-md',
  debt_payment: 'task-debt-md',
  investment: 'task-investment-md',
  negotiation: 'task-negotiation-md',
};

const TASK_LABELS: Record<string, string> = {
  savings: 'Savings',
  no_spend: 'No-spend',
  no_spend_declare: 'No-spend',
  budget: 'Budget',
  tracking: 'Tracking',
  cooking: 'Cooking',
  subscription: 'Subscription',
  reading: 'Reading',
  debt_payment: 'Debt payment',
  investment: 'Investment',
  negotiation: 'Negotiation',
};

export const getTaskArt = (type: string): ArtName => TASK_ART[type] ?? 'task-custom-md';
export const getTaskTypeLabel = (type: string): string => TASK_LABELS[type] ?? 'Custom';

/**
 * Badge for a challenge, or null when it has none. Matches on the preset's name
 * because saved challenges do not store their preset id.
 */
export function getChallengeBadge(challengeName?: string | null): ArtName | null {
  const preset = PRESET_CHALLENGES.find((p) => p.name === challengeName);
  const art = `badge-${preset?.id}`;
  return art in ART ? (art as ArtName) : null;
}

/** Medal for the top three, or null below that. */
export function getRankMedal(rank: number): ArtName | null {
  return rank === 1 ? 'rank-1-md' : rank === 2 ? 'rank-2-md' : rank === 3 ? 'rank-3-md' : null;
}
