import { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import Animated, { SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLeaderboardReorder } from '@/hooks/animations/useLeaderboardReorder';
import { findLatestCompleted, getOrdinal, getSeenResult, getSharedRank, markResultSeen } from '@/lib/results';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ChallengeCompletionGraphic } from '@/components/ChallengeCompletionGraphic';
import { Art, LoadingCoin, getRankMedal } from '@/components/icons';
import { useTheme, useThemedStyles } from '@/contexts/ThemeContext';
import { ThemeColors, tokens } from '@/constants/tokens';

interface Participant {
  id: string;
  user_id: string;
  points: number;
  rank: number;
  is_disqualified: boolean;
  dropped_out_at: string | null;
  profiles: {
    display_name: string;
    avatar_url: string | null;
  };
  completed_tasks: number;
}

// ── Per-row subcomponent so useAnimatedStyle is called at a component's top
// level, not inside a loop in the parent. ─────────────────────────────────────
interface AnimatedRowProps {
  participant: Participant;
  isCurrentUser: boolean;
  /** False hides the medal, such as before anyone has scored */
  showMedal: boolean;
  totalTasks: number;
  theme: ThemeColors;
  translateY: SharedValue<number> | undefined;
  rankScale: SharedValue<number> | undefined;
  getInitials: (name: string) => string;
}

function AnimatedParticipantRow({
  participant,
  isCurrentUser,
  showMedal,
  totalTasks,
  theme,
  translateY,
  rankScale,
  getInitials,
}: AnimatedRowProps) {
  const styles = useThemedStyles(makeStyles);
  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY?.value ?? 0 }],
  }));
  const rankPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: rankScale?.value ?? 1 }],
  }));

  const isInactive = participant.is_disqualified || !!participant.dropped_out_at;
  const medal = isInactive || !showMedal ? null : getRankMedal(participant.rank);

  return (
    <Animated.View
      style={[
        styles.participantCard,
        { backgroundColor: theme.surface },
        isCurrentUser && styles.participantCardHighlight,
        isInactive && styles.participantCardDisqualified,
        rowStyle,
      ]}
    >
      <View style={styles.participantLeft}>
        <View style={styles.rankContainer}>
          {medal ? (
            <Animated.View style={rankPulseStyle}>
              <Art name={medal} size={32} label={`Rank ${participant.rank}`} />
            </Animated.View>
          ) : (
            <Animated.Text style={[styles.rankNumber, { color: theme.subtext }, rankPulseStyle]}>
              {participant.rank}
            </Animated.Text>
          )}
        </View>

        <View style={[styles.avatar, { backgroundColor: theme.surfaceRaised }]}>
          <Text style={[styles.avatarText, { color: theme.text }]}>
            {getInitials(participant.profiles.display_name)}
          </Text>
        </View>

        <View style={styles.participantInfo}>
          <Text
            style={[
              styles.participantName,
              { color: isInactive ? theme.subtext : theme.text },
            ]}
          >
            {participant.profiles.display_name}
            {isCurrentUser && ' (You)'}
          </Text>
          {participant.is_disqualified && (
            <View style={styles.disqualifiedBadge}>
              <Text style={styles.disqualifiedText}>Disqualified</Text>
            </View>
          )}
          {participant.dropped_out_at && (
            <View style={styles.droppedOutBadge}>
              <Text style={styles.droppedOutText}>Dropped Out</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.participantRight}>
        <Text style={[styles.participantPoints, { color: isInactive ? theme.subtext : theme.text }]}>
          {participant.points} pts
        </Text>
        <ProgressBar
          progress={totalTasks > 0 ? participant.completed_tasks / totalTasks : 0}
          height={4}
          trackColor={isInactive ? theme.border : undefined}
        />
      </View>
    </Animated.View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

export default function Leaderboard() {
  const styles = useThemedStyles(makeStyles);
  const { user } = useAuth();
  const { theme } = useTheme();
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [currentUserRank, setCurrentUserRank] = useState<number>(1);
  const [currentUserPoints, setCurrentUserPoints] = useState<number>(0);
  const [maxPoints, setMaxPoints] = useState<number>(0);
  const [totalTasks, setTotalTasks] = useState<number>(0);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isDroppedOut, setIsDroppedOut] = useState(false);
  const [isDisqualified, setIsDisqualified] = useState(false);
  const [challenge, setChallenge] = useState<any>(null);
  // Challenge whose results are open. It can differ from the leaderboard's:
  // someone may already be playing the next one when the last one ends.
  const [resultsId, setResultsId] = useState<string | null>(null);
  // Results closed since launch, so a refetch can't reopen them mid-save
  const closedResults = useRef(new Set<string>());
  const router = useRouter();
  const { results: requestedResults } = useLocalSearchParams<{ results?: string }>();

  const fetchLeaderboard = async () => {
    if (!user?.id) return;

    try {
      const { data: allParticipations, error: participationsError } = await supabase
        .from('challenge_participants')
        .select('challenge_id, challenges(*)')
        .eq('user_id', user.id)
        .is('dropped_out_at', null)
        .order('joined_at', { ascending: false });
      if (participationsError) throw participationsError;

      const latestCompleted: any = findLatestCompleted(allParticipations as any[]);
      if (latestCompleted && !closedResults.current.has(latestCompleted.challenge_id)) {
        const seen = await getSeenResult(user.id);
        if (seen !== latestCompleted.challenge_id && !closedResults.current.has(latestCompleted.challenge_id)) {
          setResultsId((open) => open ?? latestCompleted.challenge_id);
        }
      }

      let participantData: any =
        allParticipations?.find((p: any) => p.challenges?.status === 'active') || null;
      let droppedOutFlag = false;

      if (!participantData) {
        const { data: droppedParticipations } = await supabase
          .from('challenge_participants')
          .select('challenge_id, challenges(*)')
          .eq('user_id', user.id)
          .not('dropped_out_at', 'is', null)
          .order('joined_at', { ascending: false });

        const droppedData =
          droppedParticipations?.find((p: any) => p.challenges?.status === 'active') || null;
        if (droppedData) {
          participantData = droppedData;
          droppedOutFlag = true;
        }
      }

      // Nothing in progress: keep the last challenge's final leaderboard up
      if (!participantData) participantData = latestCompleted;

      setIsDroppedOut(droppedOutFlag);
      setChallenge(participantData?.challenges ?? null);
      if (!participantData) setParticipants([]);

      if (participantData) {
        const cId = participantData.challenge_id;

        const { data: allParticipants } = await supabase
          .from('challenge_participants')
          .select('*, profiles(display_name, avatar_url)')
          .eq('challenge_id', cId)
          .order('points', { ascending: false });

        const { data: allTasks } = await supabase
          .from('tasks')
          .select('id, points')
          .eq('challenge_id', cId);

        const totalMaxPoints = allTasks?.reduce((sum, task) => sum + task.points, 0) || 0;
        setMaxPoints(totalMaxPoints);
        setTotalTasks(allTasks?.length || 0);

        // One query for all completions in this challenge, tallied per user —
        // avoids an N+1 (previously one count query per participant).
        const { data: completionRows } = await supabase
          .from('task_completions')
          .select('user_id')
          .eq('challenge_id', cId);

        const completionCountByUser = new Map<string, number>();
        (completionRows ?? []).forEach((row) => {
          completionCountByUser.set(row.user_id, (completionCountByUser.get(row.user_id) ?? 0) + 1);
        });

        const participantsWithCounts = (allParticipants || []).map((participant) => ({
          ...participant,
          completed_tasks: completionCountByUser.get(participant.user_id) ?? 0,
        }));

        // Rank is competitive among active players only: a disqualified or
        // dropped-out player with a high score must not outrank (or take the
        // crown from) the leading active player. Inactive players sort last.
        const qualified = participantsWithCounts.filter(p => !p.is_disqualified && !p.dropped_out_at);
        const disqualified = participantsWithCounts.filter(p => p.is_disqualified && !p.dropped_out_at);
        const droppedOut = participantsWithCounts.filter(p => p.dropped_out_at);

        const sortedParticipants = [...qualified, ...disqualified, ...droppedOut].map(
          (p, index) => ({
            ...p,
            rank: index < qualified.length ? getSharedRank(p.points, qualified) : index + 1,
          })
        );

        setParticipants(sortedParticipants as any);

        const currentUser = sortedParticipants.find(p => p.user_id === user.id);
        if (currentUser) {
          setCurrentUserRank(currentUser.rank);
          setCurrentUserPoints(currentUser.points);
          setIsDisqualified(!!currentUser.is_disqualified);
        }
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Home links here with the results to open
  useEffect(() => {
    if (!requestedResults) return;
    setResultsId(requestedResults);
    router.setParams({ results: undefined });
  }, [requestedResults]);

  const closeResults = (seen: boolean) => {
    if (!resultsId || !user) return;
    closedResults.current.add(resultsId);
    if (seen) markResultSeen(user.id, resultsId);
    setResultsId(null);
  };

  // Re-fetch every time this tab comes into focus so points stay in sync after
  // task completions (points are recomputed server-side by the DB trigger).
  useFocusEffect(
    useCallback(() => {
      if (user) fetchLeaderboard();
    }, [user])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchLeaderboard();
  };

  const getRankBannerColor = (rank: number) => {
    if (rank === 1) return theme.gold;
    const totalQualified = participants.filter(p => !p.is_disqualified).length;
    if (rank >= totalQualified - 1 && totalQualified > 2) return theme.dangerSoft;
    return theme.surfaceRaised;
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Animated reorder — hook must always be called, even before early returns
  const rowAnimations = useLeaderboardReorder(
    participants.map((p) => ({ user_id: p.user_id, rank: p.rank }))
  );

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.surface }]}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Leaderboard</Text>
        </View>
        <View style={styles.loadingContainer}>
          <LoadingCoin />
        </View>
      </View>
    );
  }

  if (resultsId && user?.id) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.surface }]}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Results</Text>
        </View>
        <ChallengeCompletionGraphic
          key={resultsId}
          challengeId={resultsId}
          userId={user.id}
          onClose={closeResults}
          onOpenWallet={() => {
            closeResults(true);
            router.push('/(tabs)/wallet');
          }}
        />
      </View>
    );
  }

  if (participants.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.surface }]}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Leaderboard</Text>
        </View>
        <View style={styles.emptyContainer}>
          <Art name="trophy-lg" size={128} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>No Active Challenge</Text>
          <Text style={[styles.emptyText, { color: theme.subtext }]}>
            Join a challenge to compete on the leaderboard
          </Text>
        </View>
      </View>
    );
  }

  const isFinal = challenge?.status === 'completed';
  const isFinalSolo = isFinal && challenge.challenge_type === 'solo';
  // Everyone ties at 0 when a challenge starts, and that isn't a lead worth gold
  const hasNoPoints = !isFinal && currentUserPoints === 0;
  const showsRank = !isDroppedOut && !isDisqualified && !isFinalSolo && !hasNoPoints;
  const bannerMedal = showsRank ? getRankMedal(currentUserRank) : null;
  const isTied = participants.filter(
    (p) => !p.is_disqualified && !p.dropped_out_at && p.rank === currentUserRank
  ).length > 1;

  let bannerColor: string = theme.surfaceRaised;
  if (showsRank && currentUserRank === 1) bannerColor = theme.gold;
  else if (showsRank && !isFinal) bannerColor = getRankBannerColor(currentUserRank);

  const place = getOrdinal(currentUserRank);
  const bannerText = isDroppedOut
    ? 'You dropped out of this challenge'
    : isDisqualified
      ? 'You were disqualified'
      : isFinalSolo
        ? 'Challenge complete'
        : isFinal
          ? `You ${isTied ? 'tied for' : 'finished'} ${place}`
          : hasNoPoints
            ? 'No points yet'
          : isTied
            ? `You're tied for ${place}`
            : `You're in ${place} place`;
  const completedByCurrentUser = participants.find(p => p.user_id === user?.id)?.completed_tasks ?? 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.surface }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {isFinal ? 'Final Leaderboard' : 'Leaderboard'}
        </Text>
        {isFinal && <Text style={styles.headerSubtitle}>{challenge.name}</Text>}
      </View>

      <View style={[styles.rankBanner, { backgroundColor: bannerColor }]}>
        {bannerMedal && <Art name={bannerMedal} size={36} />}
        <Text style={[styles.rankBannerText, { color: showsRank && currentUserRank === 1 ? theme.onGold : theme.text }]}>
          {bannerText}
        </Text>
      </View>

      {!isDroppedOut && (
        <View style={[styles.statsSection, { backgroundColor: theme.surface }]}>
          <View style={styles.pointsDisplay}>
            <Text style={[styles.pointsValue, { color: theme.primary }]}>{currentUserPoints}</Text>
            <Text style={[styles.pointsLabel, { color: theme.subtext }]}>out of {maxPoints} points</Text>
          </View>
          <View style={styles.progressSection}>
            <ProgressBar progress={maxPoints > 0 ? currentUserPoints / maxPoints : 0} />
            <Text style={[styles.progressText, { color: theme.subtext }]}>
              {completedByCurrentUser} of {totalTasks} tasks completed
            </Text>
          </View>
          {isFinal && (
            <Button title="See Your Results" variant="secondary" onPress={() => setResultsId(challenge.id)} />
          )}
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {participants.map((participant) => {
          const anim = rowAnimations[participant.user_id];
          return (
            <AnimatedParticipantRow
              key={participant.id}
              participant={participant}
              isCurrentUser={participant.user_id === user?.id}
              showMedal={isFinal || participant.points > 0}
              totalTasks={totalTasks}
              theme={theme}
              translateY={anim?.translateY}
              rankScale={anim?.rankScale}
              getInitials={getInitials}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

const makeStyles = (theme: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  header: {
    backgroundColor: theme.surface,
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: tokens.fonts.display,
    color: theme.text,
  },
  headerSubtitle: {
    fontSize: 15,
    color: theme.subtext,
    marginTop: 4,
  },
  rankBanner: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 20,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBannerText: {
    fontSize: 20,
    fontFamily: tokens.fonts.display,
    color: theme.text,
  },
  statsSection: {
    backgroundColor: theme.surface,
    padding: 24,
    gap: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  pointsDisplay: {
    alignItems: 'center',
    gap: 8,
  },
  pointsValue: {
    fontSize: 48,
    fontFamily: tokens.fonts.display,
    color: theme.primary,
  },
  pointsLabel: {
    fontSize: 16,
    color: theme.subtext,
  },
  progressSection: {
    gap: 12,
  },
  progressBarContainer: {
    flexDirection: 'row',
    gap: 4,
    height: 8,
  },
  progressSegment: {
    flex: 1,
    backgroundColor: theme.border,
    borderRadius: 2,
  },
  progressSegmentCompleted: {
    backgroundColor: theme.primary,
  },
  progressText: {
    fontSize: 14,
    color: theme.subtext,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 24,
    fontFamily: tokens.fonts.display,
    color: theme.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: theme.subtext,
    textAlign: 'center',
  },
  participantCard: {
    backgroundColor: theme.surface,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  participantCardHighlight: {
    backgroundColor: theme.primarySoft,
    borderWidth: 2,
    borderColor: theme.primary,
  },
  participantCardDisqualified: {
    backgroundColor: theme.background,
    opacity: 0.7,
  },
  participantLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  rankContainer: {
    width: 32,
    alignItems: 'center',
  },
  rankNumber: {
    fontSize: 18,
    fontFamily: tokens.fonts.display,
    color: theme.subtext,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.text,
  },
  participantInfo: {
    gap: 4,
    flex: 1,
  },
  participantName: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.text,
  },
  participantNameDisqualified: {
    color: theme.subtext,
  },
  disqualifiedBadge: {
    backgroundColor: theme.dangerSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  disqualifiedText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.danger,
  },
  droppedOutBadge: {
    backgroundColor: theme.surfaceRaised,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  droppedOutText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.subtext,
  },
  participantRight: {
    alignItems: 'flex-end',
    gap: 8,
    minWidth: 80,
  },
  participantPoints: {
    fontSize: 18,
    fontFamily: tokens.fonts.display,
    color: theme.text,
  },
  participantPointsDisqualified: {
    color: theme.subtext,
  },
  miniProgressBar: {
    width: 80,
    height: 4,
    backgroundColor: theme.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  miniProgressFill: {
    height: '100%',
    backgroundColor: theme.primary,
  },
  miniProgressFillDisqualified: {
    backgroundColor: theme.borderStrong,
  },
});
