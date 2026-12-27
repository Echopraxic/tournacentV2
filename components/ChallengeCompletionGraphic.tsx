import { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Share } from 'react-native';
import { supabase } from '@/lib/supabase';
import { getOrdinal, getSharedRank } from '@/lib/results';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Art, LoadingCoin, getChallengeBadge, getRankMedal } from '@/components/icons';
import { useThemedStyles } from '@/contexts/ThemeContext';
import { ThemeColors, tokens } from '@/constants/tokens';

interface CompletionGraphicProps {
  challengeId: string;
  userId: string;
  /** `seen` is false when the results never loaded, so they can be offered again. */
  onClose: (seen: boolean) => void;
  onOpenWallet: () => void;
}

interface Standing {
  userId: string;
  name: string;
  points: number;
  rank: number;
}

interface Money {
  amount: number;
  isSent: boolean;
}

interface Results {
  name: string;
  days: number;
  isSolo: boolean;
  isDisqualified: boolean;
  disqualificationReason: string | null;
  points: number;
  maxPoints: number;
  mandatory: [done: number, total: number];
  optional: [done: number, total: number];
  rank: number;
  isTied: boolean;
  standings: Standing[];
  /** Read from the user's own payout, never worked out from the scores. */
  payout: Money | null;
  /** Set when nobody qualified and buy-ins went back to the players. */
  refund: Money | null;
}

function sumMoney(rows: { amount: number; status: string }[]): Money | null {
  if (!rows.length) return null;
  return {
    amount: rows.reduce((sum, t) => sum + Number(t.amount), 0),
    isSent: rows.every((t) => t.status === 'verified'),
  };
}

async function fetchResults(challengeId: string, userId: string): Promise<Results> {
  const [challenge, players, tasks, completions, money] = await Promise.all([
    supabase.from('challenges').select('*').eq('id', challengeId).single(),
    supabase
      .from('challenge_participants')
      .select('*, profiles(display_name)')
      .eq('challenge_id', challengeId)
      .order('points', { ascending: false }),
    supabase.from('tasks').select('id, is_mandatory, points').eq('challenge_id', challengeId),
    supabase.from('task_completions').select('task_id').eq('user_id', userId).eq('challenge_id', challengeId),
    supabase
      .from('transactions')
      .select('amount, status, transaction_type')
      .eq('user_id', userId)
      .eq('challenge_id', challengeId)
      .in('transaction_type', ['payout', 'refund']),
  ]);

  // Supabase reports failures in the response instead of throwing
  const failed = [challenge, players, tasks, completions, money].find((r) => r.error);
  if (failed?.error) throw failed.error;

  const me = players.data!.find((p) => p.user_id === userId);
  if (!me) throw new Error('Player not found in this challenge');

  const qualified = players.data!.filter((p) => !p.is_disqualified && !p.dropped_out_at);
  const doneIds = new Set(completions.data!.map((c) => c.task_id));
  const tally = (isMandatory: boolean): [number, number] => {
    const group = tasks.data!.filter((t) => !!t.is_mandatory === isMandatory);
    return [group.filter((t) => doneIds.has(t.id)).length, group.length];
  };

  return {
    name: challenge.data.name,
    days: challenge.data.duration_days,
    isSolo: challenge.data.challenge_type === 'solo',
    isDisqualified: !!me.is_disqualified,
    disqualificationReason: me.disqualification_reason,
    points: me.points,
    maxPoints: tasks.data!.reduce((sum, t) => sum + (t.points || 0), 0),
    mandatory: tally(true),
    optional: tally(false),
    rank: getSharedRank(me.points, qualified),
    isTied: qualified.filter((p) => p.points === me.points).length > 1,
    standings: qualified.map((p: any) => ({
      userId: p.user_id,
      name: p.profiles?.display_name || 'Player',
      points: p.points,
      rank: getSharedRank(p.points, qualified),
    })),
    payout: sumMoney(money.data!.filter((t) => t.transaction_type === 'payout')),
    refund: sumMoney(money.data!.filter((t) => t.transaction_type === 'refund')),
  };
}

function getHeadline(r: Results): { title: string; body: string } {
  if (r.refund) {
    const amount = `$${r.refund.amount.toFixed(2)}`;
    return {
      title: 'Nobody qualified',
      body: r.refund.isSent
        ? `Your ${amount} buy-in was refunded to the card you paid with.`
        : `Your ${amount} buy-in is being refunded to the card you paid with.`,
    };
  }
  if (r.isDisqualified) {
    const reason = r.disqualificationReason?.trim().replace(/\.$/, '');
    return {
      title: 'You were disqualified',
      body: `${reason ? `${reason}. ` : ''}Your score doesn't count toward the final standings.`,
    };
  }
  if (r.payout) {
    return {
      title: r.isTied ? 'You tied for 1st' : 'You won',
      body: r.payout.isSent
        ? 'Your winnings were sent to your payout account.'
        : 'Go to your wallet to claim your winnings or check on them.',
    };
  }
  if (r.isSolo) {
    return { title: 'Challenge complete', body: `Your ${r.days} days are up. Here's how you did.` };
  }
  const players = r.standings.length;
  return {
    title: `You ${r.isTied ? 'tied for' : 'finished'} ${getOrdinal(r.rank)}`,
    body: `${players} ${players === 1 ? 'player' : 'players'} made the final standings.`,
  };
}

function buildShareMessage(r: Results): string {
  const result =
    r.isSolo ? `I finished ${r.name}! 🎉`
    : r.isTied ? `I tied for ${getOrdinal(r.rank)} in ${r.name}! 🎉`
    : r.rank === 1 ? `I won ${r.name}! 🏆`
    : `I finished ${getOrdinal(r.rank)} in ${r.name}! 🎉`;
  const done = r.mandatory[0] + r.optional[0];
  const total = r.mandatory[1] + r.optional[1];
  return [
    result,
    '',
    r.maxPoints > 0 ? `Score: ${r.points}/${r.maxPoints}` : `Score: ${r.points}`,
    ...(total > 0 ? [`Tasks: ${done} of ${total}`] : []),
    `Length: ${r.days} days`,
    '',
    'via Tournacent',
  ].join('\n');
}

/** Final results for one completed challenge. */
export function ChallengeCompletionGraphic({
  challengeId,
  userId,
  onClose,
  onOpenWallet,
}: CompletionGraphicProps) {
  const styles = useThemedStyles(makeStyles);
  const [results, setResults] = useState<Results | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    setResults(null);
    try {
      setResults(await fetchResults(challengeId, userId));
    } catch (error) {
      console.error('Error fetching results:', error);
      setFailed(true);
    }
  }, [challengeId, userId]);

  useEffect(() => {
    load();
  }, [load]);

  if (failed) {
    return (
      <View style={styles.centered}>
        <Art name="error-lg" size={128} />
        <Text style={styles.title}>Your results didn't load</Text>
        <Text style={styles.body}>Check your connection and try again.</Text>
        <Button title="Try Again" onPress={load} style={styles.fullWidth} />
        <Button title="Close" variant="secondary" onPress={() => onClose(false)} style={styles.fullWidth} />
      </View>
    );
  }

  if (!results) {
    return (
      <View style={styles.centered}>
        <LoadingCoin />
      </View>
    );
  }

  const r = results;
  const { title, body } = getHeadline(r);
  const isRanked = !r.isSolo && !r.isDisqualified;
  const isFirst = isRanked && r.rank === 1;
  const medal = isRanked && !isFirst ? getRankMedal(r.rank) : null;
  const canClaim = !!r.payout && !r.payout.isSent;

  // Top three, plus the user's own row when they placed lower
  const topThree = r.standings.slice(0, 3);
  const ownRow = r.standings.find((s) => s.userId === userId);
  const shownStandings = ownRow && !topThree.includes(ownRow) ? [...topThree, ownRow] : topThree;

  const handleShare = async () => {
    try {
      await Share.share({ message: buildShareMessage(r) });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <View>
          <Art
            name={isFirst ? 'trophy-won-lg' : getChallengeBadge(r.name) ?? 'trophy-lg'}
            size={isFirst ? 144 : 112}
          />
          {medal && (
            <View style={styles.medal}>
              <Art name={medal} size={48} />
            </View>
          )}
        </View>
        <Text style={styles.challengeName}>{r.name}</Text>
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
        {r.payout && (
          <Text style={styles.amount} adjustsFontSizeToFit numberOfLines={1}>
            ${r.payout.amount.toFixed(2)}
          </Text>
        )}
        {r.payout && r.isTied && <Text style={styles.body}>Your share of the prize pool</Text>}
        <Text style={styles.body}>{body}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your score</Text>
        <View style={styles.scoreRow}>
          <Text style={styles.score}>{r.points}</Text>
          <Text style={styles.scoreMax}>{r.maxPoints > 0 ? `of ${r.maxPoints} points` : 'points'}</Text>
        </View>
        {r.maxPoints > 0 && <ProgressBar progress={r.points / r.maxPoints} />}
        <View style={styles.facts}>
          {r.mandatory[1] > 0 && (
            <Fact label="Mandatory tasks" value={`${r.mandatory[0]} of ${r.mandatory[1]}`} />
          )}
          {r.optional[1] > 0 && (
            <Fact label="Optional tasks" value={`${r.optional[0]} of ${r.optional[1]}`} />
          )}
          <Fact label="Length" value={`${r.days} days`} />
        </View>
      </View>

      {!r.isSolo && shownStandings.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Final standings</Text>
          {shownStandings.map((s) => {
            const rowMedal = getRankMedal(s.rank);
            const isMe = s.userId === userId;
            return (
              <View key={s.userId} style={[styles.standing, isMe && styles.standingMe]}>
                <View style={styles.standingRank}>
                  {rowMedal ? (
                    <Art name={rowMedal} size={32} label={`Rank ${s.rank}`} />
                  ) : (
                    <Text style={styles.standingNumber}>{s.rank}</Text>
                  )}
                </View>
                <Text style={styles.standingName} numberOfLines={1}>
                  {s.name}{isMe && ' (You)'}
                </Text>
                <Text style={styles.standingPoints}>{s.points} pts</Text>
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.actions}>
        {canClaim && <Button title="Go to Wallet" onPress={onOpenWallet} />}
        {!r.isDisqualified && (
          <Button title="Share Results" variant={canClaim ? 'secondary' : 'primary'} onPress={handleShare} />
        )}
        <Button
          title="Done"
          variant={r.isDisqualified ? 'primary' : 'secondary'}
          onPress={() => onClose(true)}
        />
      </View>

      <View style={styles.footer}>
        <Art name="splash-icon" size={64} />
        <Text style={styles.footerText}>Tournacent</Text>
      </View>
    </ScrollView>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

const makeStyles = (theme: ThemeColors) => StyleSheet.create({
  content: { padding: 16, paddingBottom: 32, gap: 16 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 12 },
  fullWidth: { width: '100%' },
  hero: { alignItems: 'center', paddingTop: 16, paddingHorizontal: 16, gap: 8 },
  medal: { position: 'absolute', right: -16, bottom: -8 },
  challengeName: { fontSize: 15, fontWeight: '600', color: theme.subtext, textAlign: 'center', marginTop: 8 },
  title: { fontSize: 30, fontFamily: tokens.fonts.display, color: theme.text, textAlign: 'center' },
  amount: { fontSize: 52, fontFamily: tokens.fonts.display, color: theme.goldInk },
  body: { fontSize: 16, lineHeight: 23, color: theme.subtext, textAlign: 'center' },
  card: {
    backgroundColor: theme.surface,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    borderColor: theme.border,
    padding: 16,
    gap: 12,
  },
  cardTitle: { fontSize: 18, fontFamily: tokens.fonts.display, color: theme.text },
  scoreRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  score: { fontSize: 44, fontFamily: tokens.fonts.display, color: theme.primary },
  scoreMax: { fontSize: 16, color: theme.subtext },
  facts: { gap: 8 },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  factLabel: { fontSize: 15, color: theme.subtext },
  factValue: { fontSize: 15, fontWeight: '600', color: theme.text },
  standing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: tokens.radius.sm,
  },
  standingMe: { backgroundColor: theme.primarySoft },
  standingRank: { width: 32, alignItems: 'center' },
  standingNumber: { fontSize: 18, fontFamily: tokens.fonts.display, color: theme.text },
  standingName: { flex: 1, fontSize: 16, fontWeight: '600', color: theme.text },
  standingPoints: { fontSize: 15, fontWeight: '600', color: theme.text },
  actions: { gap: 12 },
  footer: { alignItems: 'center', gap: 4, marginTop: 8 },
  footerText: { fontSize: 18, fontFamily: tokens.fonts.display, color: theme.text },
});
