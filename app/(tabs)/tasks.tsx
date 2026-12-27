import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Image,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useFocusEffect } from 'expo-router';
import { GestureDetector } from 'react-native-gesture-handler';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useSwipeAction } from '@/hooks/animations/useSwipeAction';
import { useScalePress } from '@/hooks/animations/useScalePress';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { AlertTriangle, Upload, ImageIcon, Check } from 'lucide-react-native';
import { FormModal } from '@/components/FormModal';
import { QuizModal } from '@/components/QuizModal';
import { CounterModal, parseCounterTarget } from '@/components/CounterModal';
import { TextEntryModal } from '@/components/TextEntryModal';
import { SocialMediaShareModal } from '@/components/SocialMediaShareModal';
import { showMilestoneNotification } from '@/lib/notifications';
import { Art, LoadingCoin, getTaskArt, getTaskTypeLabel } from '@/components/icons';
import { useTheme, useThemedStyles } from '@/contexts/ThemeContext';
import { getTaskTypeColor, ThemeColors, tokens } from '@/constants/tokens';

interface Task {
  id: string;
  title: string;
  description: string;
  points: number;
  is_mandatory: boolean;
  task_type: string;
  verification_type: string;
  form_id: string | null;
  completed: boolean;
}

// Plaid primary category → user-friendly label mapping for the no-spend declaration UI.
// These map to the `personal_finance_category.primary` values Plaid returns.
const NO_SPEND_CATEGORIES = [
  { id: 'FOOD_AND_DRINK', label: 'Restaurants & Food Delivery' },
  { id: 'ENTERTAINMENT', label: 'Entertainment' },
  { id: 'SHOPPING', label: 'Shopping & Retail' },
  { id: 'TRAVEL', label: 'Travel' },
  { id: 'PERSONAL_CARE', label: 'Personal Care' },
  { id: 'TRANSPORTATION', label: 'Transportation' },
  { id: 'GENERAL_MERCHANDISE', label: 'General Merchandise' },
  { id: 'RECREATION', label: 'Recreation' },
] as const;

/**
 * Individual swipeable task card.
 * Each card needs its own useSwipeAction instance, so it must be a
 * separate component (hooks cannot be called inside a .map()).
 *
 * Swipe right past 40% of screen width to trigger onSwipeComplete,
 * which opens the completion modal (or directly completes self-report tasks).
 * Completed and disabled tasks are not swipeable.
 */
function SwipeableTaskCard({
  task,
  onPress,
  counterProgress,
}: {
  task: Task;
  onPress: (task: Task) => void;
  counterProgress?: { current: number; target: number };
}) {
  const styles = useThemedStyles(makeStyles);
  const { theme, mode } = useTheme();
  const { gesture, animatedStyle, underlayStyle } = useSwipeAction({
    onAction: () => onPress(task),
    disabled: task.completed,
  });

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.swipeContainer}>
        {/* Green underlay revealed on swipe */}
        <Animated.View style={[styles.swipeUnderlay, underlayStyle]}>
          <Check color={theme.onPrimary} size={24} />
        </Animated.View>

        <Animated.View
          style={[
            styles.taskCard,
            { backgroundColor: task.completed ? theme.primarySoft : theme.surface },
            task.completed && styles.taskCardCompleted,
            animatedStyle,
          ]}
        >
          <TouchableOpacity
            onPress={() => onPress(task)}
            disabled={task.completed}
            activeOpacity={0.85}
          >
            <View style={styles.taskContent}>
              <View style={styles.taskLeft}>
                {task.completed ? (
                  <Art name="check-md" size={40} label="Completed" />
                ) : (
                  <Art name={getTaskArt(task.task_type)} size={40} />
                )}
                <View style={styles.taskInfo}>
                  <View style={styles.taskTitleRow}>
                    <Text
                      style={[
                        styles.taskTitle,
                        { color: task.completed ? theme.primary : theme.text },
                      ]}
                    >
                      {task.title}
                    </Text>
                    {task.is_mandatory && (
                      <AlertTriangle color={theme.danger} size={16} />
                    )}
                  </View>
                  <Text style={[styles.taskDescription, { color: theme.subtext }]}>
                    {task.description}
                  </Text>
                  <View
                    style={[
                      styles.taskTypeBadge,
                      { backgroundColor: `${getTaskTypeColor(task.task_type, mode)}15` },
                    ]}
                  >
                    <Text
                      style={[
                        styles.taskTypeText,
                        { color: getTaskTypeColor(task.task_type, mode) },
                      ]}
                    >
                      {getTaskTypeLabel(task.task_type)}
                    </Text>
                  </View>
                  {counterProgress && !task.completed && (
                    <View style={styles.counterProgressRow}>
                      <View style={styles.counterProgressTrack}>
                        <View
                          style={[
                            styles.counterProgressFill,
                            {
                              width: `${Math.min(
                                (counterProgress.current / counterProgress.target) * 100,
                                100
                              )}%` as any,
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.counterProgressLabel}>
                        {counterProgress.current} / {counterProgress.target}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
              <View
                style={[
                  styles.pointsBadge,
                  task.completed ? styles.pointsBadgeCompleted : { backgroundColor: theme.surfaceRaised },
                ]}
              >
                <Text
                  style={[
                    styles.pointsText,
                    { color: task.completed ? theme.primary : theme.text },
                  ]}
                >
                  {task.points}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

/** Animated confirm button for modals — springs on press. */
function ConfirmButton({
  title,
  onPress,
  disabled = false,
  style,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  style?: object;
}) {
  const styles = useThemedStyles(makeStyles);
  const { animatedStyle, onPressIn, onPressOut } = useScalePress();
  return (
    <Animated.View style={[animatedStyle, styles.modalButtonConfirm, disabled && styles.modalButtonDisabled, style]}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={disabled}
        style={styles.confirmInner}
      >
        <Text style={styles.modalButtonConfirmText}>{title}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function Tasks() {
  const styles = useThemedStyles(makeStyles);
  const { user } = useAuth();
  const { theme } = useTheme();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [totalPoints, setTotalPoints] = useState(0);
  const [maxPoints, setMaxPoints] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; isError: boolean } | null>(null);
  const [evidenceUri, setEvidenceUri] = useState<string | null>(null);
  const [evidenceMime, setEvidenceMime] = useState<string>('image/jpeg');
  const [uploading, setUploading] = useState(false);
  const [isDroppedOut, setIsDroppedOut] = useState(false);
  const [categoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [formModalVisible, setFormModalVisible] = useState(false);
  const [quizModalVisible, setQuizModalVisible] = useState(false);
  const [counterModalVisible, setCounterModalVisible] = useState(false);
  const [counterMap, setCounterMap] = useState<Record<string, number>>({});
  const [textModalVisible, setTextModalVisible] = useState(false);
  const [socialMediaModalVisible, setSocialMediaModalVisible] = useState(false);

  const fetchTasks = async () => {
    if (!user) return;

    try {
      const { data: allParticipations } = await supabase
        .from('challenge_participants')
        .select('challenge_id, points, challenges(*)')
        .eq('user_id', user.id)
        .is('dropped_out_at', null)
        .order('joined_at', { ascending: false });

      let participantData: any =
        allParticipations?.find((p: any) => p.challenges?.status === 'active') || null;
      let droppedOut = false;

      if (!participantData) {
        const { data: droppedParticipations } = await supabase
          .from('challenge_participants')
          .select('challenge_id, points, challenges(*)')
          .eq('user_id', user.id)
          .not('dropped_out_at', 'is', null)
          .order('joined_at', { ascending: false });

        const droppedData =
          droppedParticipations?.find((p: any) => p.challenges?.status === 'active') || null;
        if (droppedData) {
          participantData = droppedData;
          droppedOut = true;
        }
      }

      setIsDroppedOut(droppedOut);

      if (participantData) {
        setChallengeId(participantData.challenge_id);
        setTotalPoints(participantData.points);

        const { data: tasksData } = await supabase
          .from('tasks')
          .select('*')
          .eq('challenge_id', participantData.challenge_id)
          .order('points', { ascending: false });

        const { data: completionsData } = await supabase
          .from('task_completions')
          .select('task_id')
          .eq('user_id', user.id)
          .eq('challenge_id', participantData.challenge_id);

        const completedIds = new Set(
          completionsData?.map((c) => c.task_id) || []
        );

        const tasksWithCompletion = tasksData?.map((task) => ({
          ...task,
          completed: completedIds.has(task.id),
        })) || [];

        setTasks(tasksWithCompletion);
        setCompletedCount(completedIds.size);

        const counterTaskIds = tasksData
          ?.filter(t => t.verification_type === 'counter')
          .map(t => t.id) ?? [];
        if (counterTaskIds.length > 0) {
          const { data: countersData } = await supabase
            .from('task_counters')
            .select('task_id, count')
            .eq('user_id', user.id)
            .in('task_id', counterTaskIds);
          const map: Record<string, number> = {};
          countersData?.forEach(c => { map[c.task_id] = c.count; });
          setCounterMap(map);
        }

        const max = tasksData?.reduce((sum, task) => sum + task.points, 0) || 0;
        setMaxPoints(max);
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      if (user) fetchTasks();
    }, [user])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchTasks();
  };

  const handleTaskPress = (task: Task) => {
    if (!task.completed) {
      if (task.task_type === 'no_spend_declare') {
        setSelectedTask(task);
        setSelectedCategories([]);
        setCategoryPickerVisible(true);
      } else if (task.verification_type === 'form') {
        setSelectedTask(task);
        setFormModalVisible(true);
      } else if (task.verification_type === 'quiz') {
        setSelectedTask(task);
        setQuizModalVisible(true);
      } else if (task.verification_type === 'counter') {
        setSelectedTask(task);
        setCounterModalVisible(true);
      } else if (task.verification_type === 'text') {
        setSelectedTask(task);
        setTextModalVisible(true);
      } else if (task.title === 'Create Social Media Share Graphic') {
        setSelectedTask(task);
        setSocialMediaModalVisible(true);
      } else {
        setSelectedTask(task);
        setEvidenceUri(null);
        setModalVisible(true);
      }
    }
  };

  const toggleCategory = (id: string) => {
    setSelectedCategories((prev) => {
      if (prev.includes(id)) return prev.filter((c) => c !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const handleDeclareCategories = async () => {
    if (!selectedTask || !challengeId || !user || selectedCategories.length !== 3) return;
    setUploading(true);
    try {
      const { error } = await supabase.from('user_no_spend_categories').insert(
        selectedCategories.map((cat) => ({
          user_id: user.id,
          challenge_id: challengeId,
          plaid_category: cat,
        }))
      );
      if (error) throw error;

      // Categories are declared above; complete-task verifies all 3 exist,
      // records the completion, and the points trigger derives the score.
      const { data: result, error: fnErr } = await supabase.functions.invoke('complete-task', {
        body: { task_id: selectedTask.id },
      });
      if (fnErr) throw fnErr;
      if (!result?.success) {
        setFeedback({ message: result?.message || 'Failed to complete task', isError: true });
        setTimeout(() => setFeedback(null), 3000);
        return;
      }

      setCategoryPickerVisible(false);
      setSelectedCategories([]);
      setFeedback({ message: result.message || `Categories declared! +${selectedTask.points} points`, isError: false });
      setTimeout(() => setFeedback(null), 3000);
      fetchTasks();
    } catch (error: any) {
      setFeedback({ message: error.message || 'Failed to save categories', isError: true });
      setTimeout(() => setFeedback(null), 3000);
    } finally {
      setUploading(false);
    }
  };

  const handlePickEvidence = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      setFeedback({ message: 'Photo library access is required to upload evidence.', isError: true });
      setTimeout(() => setFeedback(null), 3000);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const mime = asset.mimeType ?? 'image/jpeg';
      const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp'];
      if (!ALLOWED_IMAGE_TYPES.includes(mime.toLowerCase())) {
        setFeedback({ message: 'Only JPEG, PNG, HEIC, or WebP images are allowed.', isError: true });
        setTimeout(() => setFeedback(null), 3000);
        return;
      }
      setEvidenceUri(asset.uri);
      setEvidenceMime(mime);
    }
  };

  const handleSocialMediaShareComplete = async () => {
    setSocialMediaModalVisible(false);
    setFeedback({
      message: 'Now take a screenshot of the graphic and upload it as your evidence.',
      isError: false,
    });
    setTimeout(() => {
      setSelectedTask(selectedTask);
      setEvidenceUri(null);
      setModalVisible(true);
    }, 1500);
  };

  const uploadEvidence = async (taskId: string): Promise<string | null> => {
    if (!evidenceUri || !user) return null;
    const response = await fetch(evidenceUri);
    const blob = await response.blob();
    const path = `${user.id}/${taskId}`;
    const { error } = await supabase.storage
      .from('task-evidence')
      .upload(path, blob, { contentType: evidenceMime, upsert: true });
    if (error) throw error;
    return path;
  };

  const handleCompleteTask = async () => {
    if (!selectedTask || !challengeId || !user) return;
    setUploading(true);

    try {
      // Photo evidence is uploaded client-side (to the user's namespaced path);
      // its path is handed to complete-task, which performs all verification,
      // records the completion, and lets the DB trigger derive the score.
      let evidenceStoragePath: string | null = null;
      if (selectedTask.verification_type === 'photo') {
        evidenceStoragePath = await uploadEvidence(selectedTask.id);
      }

      const { data: result, error: fnErr } = await supabase.functions.invoke('complete-task', {
        body: { task_id: selectedTask.id, evidence_url: evidenceStoragePath },
      });
      if (fnErr) throw fnErr;
      if (!result?.success) {
        setModalVisible(false);
        setFeedback({ message: result?.message || 'Could not complete task', isError: true });
        setTimeout(() => setFeedback(null), 5000);
        return;
      }

      setModalVisible(false);
      setSelectedTask(null);
      setEvidenceUri(null);
      setFeedback({ message: result.message || `Task completed! +${selectedTask.points} points`, isError: false });
      setTimeout(() => setFeedback(null), 3000);

      // Fire a 50% milestone notification the first time the user crosses half-way.
      const newCompleted = completedCount + 1;
      const wasBelow = completedCount < Math.ceil(tasks.length / 2);
      const isNowAt  = newCompleted >= Math.ceil(tasks.length / 2);
      if (wasBelow && isNowAt && tasks.length > 1) {
        showMilestoneNotification(50).catch(() => {});
      }

      fetchTasks();
    } catch (error: any) {
      setFeedback({ message: error.message || 'Failed to complete task', isError: true });
      setTimeout(() => setFeedback(null), 3000);
    } finally {
      setUploading(false);
    }
  };

  const progressPercentage = maxPoints > 0 ? (totalPoints / maxPoints) * 100 : 0;
  const totalTasksCount = tasks.length;

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Tasks</Text>
        </View>
        <View style={styles.loadingContainer}>
          <LoadingCoin />
        </View>
      </View>
    );
  }

  if (!challengeId) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Tasks</Text>
        </View>
        <View style={styles.emptyContainer}>
          <Art name="trophy-lg" size={128} />
          <Text style={styles.emptyTitle}>No Active Challenge</Text>
          <Text style={styles.emptyText}>
            Join a challenge to see your tasks
          </Text>
        </View>
      </View>
    );
  }

  if (isDroppedOut) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Tasks</Text>
        </View>
        <View style={styles.droppedOutBanner}>
          <Text style={styles.droppedOutBannerTitle}>You've dropped out</Text>
          <Text style={styles.droppedOutBannerText}>
            You can view tasks but can no longer complete them.
          </Text>
        </View>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {tasks.map((task) => (
            <View
              key={task.id}
              style={[styles.taskCard, styles.taskCardDisabled]}
            >
              <View style={styles.taskContent}>
                <View style={styles.taskLeft}>
                  {task.completed ? (
                    <Art name="check-md" size={40} label="Completed" />
                  ) : (
                    <Art name={getTaskArt(task.task_type)} size={40} />
                  )}
                  <View style={styles.taskInfo}>
                    <View style={styles.taskTitleRow}>
                      <Text style={[styles.taskTitle, styles.taskTitleDisabled]}>
                        {task.title}
                      </Text>
                      {task.is_mandatory && (
                        <AlertTriangle color={theme.borderStrong} size={16} />
                      )}
                    </View>
                    <Text style={styles.taskDescription}>{task.description}</Text>
                    <View
                      style={[
                        styles.taskTypeBadge,
                        { backgroundColor: theme.surfaceRaised },
                      ]}
                    >
                      <Text style={[styles.taskTypeText, { color: theme.subtext }]}>
                        {getTaskTypeLabel(task.task_type)}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={[styles.pointsBadge, styles.pointsBadgeDisabled]}>
                  <Text style={[styles.pointsText, styles.pointsTextDisabled]}>
                    {task.points}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.surface }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Tasks</Text>
      </View>

      <View style={[styles.statsHeader, { backgroundColor: theme.surface }]}>
        <View style={styles.pointsRow}>
          <View>
            <Text style={[styles.pointsLabel, { color: theme.subtext }]}>Total Points</Text>
            <Text style={[styles.pointsValue, { color: theme.text }]}>{totalPoints}</Text>
          </View>
          <View style={styles.maxPoints}>
            <Text style={[styles.maxPointsText, { color: theme.subtext }]}>out of {maxPoints}</Text>
          </View>
        </View>

        <View style={styles.progressSection}>
          <ProgressBar progress={maxPoints > 0 ? totalPoints / maxPoints : 0} />
          <Text style={[styles.progressText, { color: theme.subtext }]}>
            {completedCount} of {totalTasksCount} tasks completed
          </Text>
        </View>
      </View>

      {feedback && (
        <View style={[styles.feedbackBanner, feedback.isError ? styles.feedbackError : styles.feedbackSuccess]}>
          <Text style={styles.feedbackText}>{feedback.message}</Text>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {tasks.map((task) => (
          <SwipeableTaskCard
            key={task.id}
            task={task}
            onPress={handleTaskPress}
            counterProgress={
              task.verification_type === 'counter'
                ? {
                    current: counterMap[task.id] ?? 0,
                    target: parseCounterTarget(task.title),
                  }
                : undefined
            }
          />
        ))}
      </ScrollView>

      {/* Category declaration modal for no_spend_declare tasks */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={categoryPickerVisible}
        onRequestClose={() => setCategoryPickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Declare No-Spend Categories</Text>
            <Text style={styles.modalDescription}>
              Choose exactly 3 spending categories you'll avoid for the entire challenge.
              Any transaction in these categories will break your streak.
            </Text>
            <Text style={styles.categoryCount}>
              {selectedCategories.length} / 3 selected
            </Text>
            <View style={styles.categoryGrid}>
              {NO_SPEND_CATEGORIES.map((cat) => {
                const selected = selectedCategories.includes(cat.id);
                const disabled = !selected && selectedCategories.length >= 3;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryChip,
                      selected && styles.categoryChipSelected,
                      disabled && styles.categoryChipDisabled,
                    ]}
                    onPress={() => toggleCategory(cat.id)}
                    disabled={disabled}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        selected && styles.categoryChipTextSelected,
                        disabled && styles.categoryChipTextDisabled,
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalButtonCancel}
                onPress={() => setCategoryPickerVisible(false)}
              >
                <Text style={styles.modalButtonCancelText}>Cancel</Text>
              </TouchableOpacity>
              <ConfirmButton
                title={uploading ? 'Saving…' : `Confirm (+${selectedTask?.points ?? 0} pts)`}
                onPress={handleDeclareCategories}
                disabled={selectedCategories.length !== 3 || uploading}
                style={styles.flex1}
              />
            </View>
          </View>
        </View>
      </Modal>

      <FormModal
        visible={formModalVisible}
        task={selectedTask}
        challengeId={challengeId ?? ''}
        userId={user?.id ?? ''}
        totalPoints={totalPoints}
        onClose={() => {
          setFormModalVisible(false);
          setSelectedTask(null);
        }}
        onComplete={(points) => {
          setFormModalVisible(false);
          setSelectedTask(null);
          setFeedback({ message: `Task completed! +${points} points`, isError: false });
          setTimeout(() => setFeedback(null), 3000);
          fetchTasks();
        }}
      />

      <QuizModal
        visible={quizModalVisible}
        task={selectedTask}
        challengeId={challengeId ?? ''}
        userId={user?.id ?? ''}
        totalPoints={totalPoints}
        onClose={() => {
          setQuizModalVisible(false);
          setSelectedTask(null);
        }}
        onComplete={(points) => {
          setQuizModalVisible(false);
          setSelectedTask(null);
          setFeedback({ message: `Task completed! +${points} points`, isError: false });
          setTimeout(() => setFeedback(null), 3000);
          fetchTasks();
        }}
      />

      <CounterModal
        visible={counterModalVisible}
        task={selectedTask}
        challengeId={challengeId ?? ''}
        userId={user?.id ?? ''}
        totalPoints={totalPoints}
        initialCount={selectedTask ? (counterMap[selectedTask.id] ?? 0) : 0}
        onClose={() => {
          setCounterModalVisible(false);
          setSelectedTask(null);
        }}
        onComplete={(points) => {
          setCounterModalVisible(false);
          setSelectedTask(null);
          setFeedback({ message: `Task completed! +${points} points`, isError: false });
          setTimeout(() => setFeedback(null), 3000);
          fetchTasks();
        }}
        onCounterUpdate={(taskId, count) => {
          setCounterMap(prev => ({ ...prev, [taskId]: count }));
        }}
      />

      <TextEntryModal
        visible={textModalVisible}
        task={selectedTask}
        challengeId={challengeId ?? ''}
        userId={user?.id ?? ''}
        totalPoints={totalPoints}
        onClose={() => {
          setTextModalVisible(false);
          setSelectedTask(null);
        }}
        onComplete={(points) => {
          setTextModalVisible(false);
          setSelectedTask(null);
          setFeedback({ message: `Task completed! +${points} points`, isError: false });
          setTimeout(() => setFeedback(null), 3000);
          fetchTasks();
        }}
      />

      <SocialMediaShareModal
        visible={socialMediaModalVisible}
        onClose={() => {
          setSocialMediaModalVisible(false);
          setSelectedTask(null);
        }}
        onComplete={handleSocialMediaShareComplete}
      />

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedTask?.verification_type === 'photo' ? (
              <>
                <Text style={styles.modalTitle}>Upload Evidence</Text>
                <Text style={styles.modalDescription}>
                  {selectedTask?.description}
                </Text>

                <TouchableOpacity style={styles.uploadArea} onPress={handlePickEvidence}>
                  {evidenceUri ? (
                    <Image source={{ uri: evidenceUri }} style={styles.evidencePreview} resizeMode="cover" />
                  ) : (
                    <View style={styles.uploadPlaceholder}>
                      <ImageIcon size={32} color={theme.subtext} />
                      <Text style={styles.uploadPlaceholderText}>Tap to choose a screenshot</Text>
                    </View>
                  )}
                </TouchableOpacity>

                {evidenceUri && (
                  <TouchableOpacity onPress={handlePickEvidence}>
                    <Text style={styles.changePhotoText}>Change photo</Text>
                  </TouchableOpacity>
                )}

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.modalButtonCancel}
                    onPress={() => { setModalVisible(false); setEvidenceUri(null); }}
                  >
                    <Text style={styles.modalButtonCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <ConfirmButton
                    title={uploading ? 'Uploading…' : `Submit (+${selectedTask?.points} pts)`}
                    onPress={handleCompleteTask}
                    disabled={!evidenceUri || uploading}
                    style={styles.flex1}
                  />
                </View>
              </>
            ) : (
              <>
                <Text style={styles.modalTitle}>Complete Task?</Text>
                <Text style={styles.modalDescription}>
                  This will add {selectedTask?.points} points to your score.
                </Text>
                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.modalButtonCancel}
                    onPress={() => setModalVisible(false)}
                  >
                    <Text style={styles.modalButtonCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <ConfirmButton
                    title="Complete"
                    onPress={handleCompleteTask}
                    style={styles.flex1}
                  />
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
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
  statsHeader: {
    backgroundColor: theme.surface,
    padding: 20,
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  pointsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pointsLabel: {
    fontSize: 14,
    color: theme.subtext,
    marginBottom: 4,
  },
  pointsValue: {
    fontSize: 32,
    fontFamily: tokens.fonts.display,
    color: theme.text,
  },
  maxPoints: {
    alignItems: 'flex-end',
  },
  maxPointsText: {
    fontSize: 14,
    color: theme.subtext,
  },
  progressSection: {
    gap: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: theme.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.primary,
  },
  progressText: {
    fontSize: 12,
    color: theme.subtext,
    textAlign: 'center',
  },
  feedbackBanner: {
    padding: 12,
    alignItems: 'center',
  },
  feedbackSuccess: {
    backgroundColor: theme.primarySoft,
  },
  feedbackError: {
    backgroundColor: theme.dangerSoft,
  },
  feedbackText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.text,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 12,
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
  swipeContainer: {
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 0,
  },
  swipeUnderlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.primary,
    borderRadius: 12,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: 24,
  },
  taskCard: {
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  flex1: { flex: 1 },
  confirmInner: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  taskCardCompleted: {
    backgroundColor: theme.primarySoft,
    borderWidth: 1,
    borderColor: theme.primary,
  },
  taskCardDisabled: {
    backgroundColor: theme.background,
    opacity: 0.7,
  },
  taskTitleDisabled: {
    color: theme.subtext,
  },
  pointsBadgeDisabled: {
    backgroundColor: theme.surfaceRaised,
  },
  pointsTextDisabled: {
    color: theme.subtext,
  },
  droppedOutBanner: {
    backgroundColor: theme.surfaceRaised,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    padding: 20,
    alignItems: 'center',
    gap: 4,
  },
  droppedOutBannerTitle: {
    fontSize: 18,
    fontFamily: tokens.fonts.display,
    color: theme.text,
  },
  droppedOutBannerText: {
    fontSize: 14,
    color: theme.subtext,
    textAlign: 'center',
  },
  taskContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  taskLeft: {
    flexDirection: 'row',
    gap: 12,
    flex: 1,
  },
  taskInfo: {
    flex: 1,
    gap: 8,
  },
  taskTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  taskTitle: {
    fontSize: 16,
    fontFamily: tokens.fonts.display,
    color: theme.text,
    flex: 1,
  },
  taskTitleCompleted: {
    color: theme.primary,
  },
  taskDescription: {
    fontSize: 14,
    color: theme.subtext,
    lineHeight: 20,
  },
  taskTypeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  taskTypeText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  pointsBadge: {
    backgroundColor: theme.surfaceRaised,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: 50,
    alignItems: 'center',
  },
  pointsBadgeCompleted: {
    backgroundColor: theme.primarySoft,
  },
  pointsText: {
    fontSize: 18,
    fontFamily: tokens.fonts.display,
    color: theme.text,
  },
  pointsTextCompleted: {
    color: theme.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 16,
  },
  modalTitle: {
    fontSize: 24,
    fontFamily: tokens.fonts.display,
    color: theme.text,
  },
  modalDescription: {
    fontSize: 16,
    color: theme.subtext,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  modalButtonCancel: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: theme.surfaceRaised,
    alignItems: 'center',
  },
  modalButtonCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.text,
  },
  modalButtonConfirm: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: theme.primary,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  modalButtonConfirmText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.onPrimary,
  },
  modalButtonDisabled: {
    opacity: 0.4,
  },
  uploadArea: {
    borderWidth: 2,
    borderColor: theme.border,
    borderStyle: 'dashed',
    borderRadius: 12,
    overflow: 'hidden',
    height: 180,
  },
  uploadPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.background,
  },
  uploadPlaceholderText: {
    fontSize: 14,
    color: theme.subtext,
  },
  evidencePreview: {
    width: '100%',
    height: '100%',
  },
  changePhotoText: {
    fontSize: 13,
    color: theme.primary,
    textAlign: 'center',
    marginTop: -4,
  },
  counterProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  counterProgressTrack: {
    flex: 1,
    height: 4,
    backgroundColor: theme.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  counterProgressFill: {
    height: '100%',
    backgroundColor: theme.primary,
    borderRadius: 2,
  },
  counterProgressLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.subtext,
    minWidth: 32,
    textAlign: 'right',
  },
  categoryCount: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.subtext,
    textAlign: 'center',
    marginTop: -4,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: theme.border,
    backgroundColor: theme.background,
  },
  categoryChipSelected: {
    borderColor: theme.primary,
    backgroundColor: theme.primarySoft,
  },
  categoryChipDisabled: {
    borderColor: theme.border,
    backgroundColor: theme.background,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.text,
  },
  categoryChipTextSelected: {
    color: theme.primary,
  },
  categoryChipTextDisabled: {
    color: theme.borderStrong,
  },
});
