import { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { supabase } from '@/lib/supabase';
import { QUIZZES, scoreToProfile, type QuizDefinition } from '@/lib/quizzes';
import { useTheme, useThemedStyles } from '@/contexts/ThemeContext';
import { ThemeColors, tokens } from '@/constants/tokens';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface QuizTask {
  id: string;
  title: string;
  description: string;
  form_id: string | null;
  points: number;
}

interface QuizModalProps {
  visible: boolean;
  task: QuizTask | null;
  challengeId: string;
  userId: string;
  totalPoints: number;
  onClose: () => void;
  onComplete: (points: number) => void;
}

// ─── QuizModal ────────────────────────────────────────────────────────────────

export function QuizModal({
  visible,
  task,
  challengeId,
  userId,
  totalPoints,
  onClose,
  onComplete,
}: QuizModalProps) {
  const { mode } = useTheme();
  const s = useThemedStyles(makeStyles);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const quiz: QuizDefinition | null = task?.form_id ? QUIZZES[task.form_id] ?? null : null;

  const totalScore = useMemo(() => {
    if (!quiz) return 0;
    return quiz.questions.reduce((sum, q) => {
      const choiceId = answers[q.id];
      if (!choiceId) return sum;
      const choice = q.choices.find(c => c.id === choiceId);
      return sum + (choice?.score ?? 0);
    }, 0);
  }, [quiz, answers]);

  const answeredCount = quiz ? Object.keys(answers).length : 0;
  const allAnswered = quiz ? answeredCount === quiz.questions.length : false;
  const profile = quiz && allAnswered ? scoreToProfile(quiz, totalScore) : null;

  const handleSelect = (questionId: string, choiceId: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: choiceId }));
  };

  const handleClose = () => {
    setAnswers({});
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!task || !quiz || !allAnswered || !profile || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const { error: quizErr } = await supabase.from('task_quiz_submissions').insert({
        user_id: userId,
        task_id: task.id,
        challenge_id: challengeId,
        quiz_id: task.form_id,
        answers,
        score: totalScore,
        profile_label: profile.label,
      });
      if (quizErr) throw quizErr;

      // Completion + scoring are server-authoritative (complete-task verifies
      // the submission exists and the points trigger derives the score).
      const { data: result, error: fnErr } = await supabase.functions.invoke('complete-task', {
        body: { task_id: task.id },
      });
      if (fnErr) throw fnErr;
      if (!result?.success) { setError(result?.message || 'Could not complete task'); return; }

      setAnswers({});
      onComplete(task.points);
    } catch (err: any) {
      setError(err.message || 'Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  if (!task || !quiz) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={s.overlay}>
          <View style={s.sheet}>
            {/* Header */}
            <View style={s.header}>
              <Text style={s.headerTitle}>{task.title}</Text>
              <Text style={s.headerDesc}>{task.description}</Text>
              <View style={s.progressRow}>
                <View style={s.progressTrack}>
                  <View
                    style={[
                      s.progressFill,
                      { width: `${(answeredCount / quiz.questions.length) * 100}%` },
                    ]}
                  />
                </View>
                <Text style={s.progressLabel}>
                  {answeredCount} / {quiz.questions.length}
                </Text>
              </View>
            </View>

            <ScrollView
              style={s.scroll}
              contentContainerStyle={s.scrollContent}
              keyboardShouldPersistTaps="handled"
            >
              {quiz.questions.map((question, qIndex) => {
                const selected = answers[question.id];
                return (
                  <View key={question.id} style={s.questionCard}>
                    <Text style={s.questionNumber}>Question {qIndex + 1}</Text>
                    <Text style={s.questionText}>{question.text}</Text>
                    <View style={s.choiceList}>
                      {question.choices.map(choice => {
                        const isSelected = selected === choice.id;
                        return (
                          <TouchableOpacity
                            key={choice.id}
                            style={[s.choiceBtn, isSelected && s.choiceBtnSelected]}
                            onPress={() => handleSelect(question.id, choice.id)}
                            activeOpacity={0.7}
                          >
                            <View
                              style={[s.choiceRadio, isSelected && s.choiceRadioSelected]}
                            >
                              {isSelected && <View style={s.choiceRadioDot} />}
                            </View>
                            <Text
                              style={[s.choiceText, isSelected && s.choiceTextSelected]}
                            >
                              {choice.text}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                );
              })}

              {/* Profile result — appears once all questions are answered */}
              {profile && (
                <View style={[s.profileCard, { borderColor: tokens.task[mode][profile.color] }]}>
                  <Text style={s.profileHeading}>Your Investment Profile</Text>
                  <View style={[s.profileBadge, { backgroundColor: tokens.task[mode][profile.color] }]}>
                    <Text style={s.profileBadgeText}>{profile.label}</Text>
                  </View>
                  <Text style={s.profileScore}>Score: {totalScore} / {quiz.questions.length * 4}</Text>
                  <Text style={s.profileDescription}>{profile.description}</Text>
                </View>
              )}

              {error && <Text style={s.errorText}>{error}</Text>}

              <View style={s.buttonRow}>
                <TouchableOpacity style={s.cancelBtn} onPress={handleClose}>
                  <Text style={s.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    s.submitBtn,
                    (!allAnswered || submitting) && s.submitBtnDisabled,
                  ]}
                  onPress={handleSubmit}
                  disabled={!allAnswered || submitting}
                >
                  <Text style={s.submitBtnText}>
                    {submitting ? 'Submitting…' : `Submit (+${task.points} pts)`}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const makeStyles = (theme: ThemeColors) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: theme.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '95%',
  },
  header: {
    padding: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    gap: 6,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: tokens.fonts.display,
    color: theme.text,
  },
  headerDesc: {
    fontSize: 14,
    color: theme.subtext,
    lineHeight: 20,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: theme.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.primary,
    borderRadius: 3,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.subtext,
    width: 36,
    textAlign: 'right',
  },
  scroll: { flex: 1 },
  scrollContent: {
    padding: 20,
    gap: 16,
    paddingBottom: 40,
  },
  questionCard: {
    backgroundColor: theme.background,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.border,
    gap: 12,
  },
  questionNumber: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.subtext,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  questionText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.text,
    lineHeight: 22,
  },
  choiceList: {
    gap: 8,
  },
  choiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.surface,
    borderWidth: 1.5,
    borderColor: theme.border,
    borderRadius: 10,
    padding: 12,
  },
  choiceBtnSelected: {
    borderColor: theme.primary,
    backgroundColor: theme.primarySoft,
  },
  choiceRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceRadioSelected: {
    borderColor: theme.primary,
  },
  choiceRadioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.primary,
  },
  choiceText: {
    fontSize: 14,
    color: theme.text,
    flex: 1,
    lineHeight: 20,
  },
  choiceTextSelected: {
    color: theme.primary,
    fontWeight: '600',
  },
  profileCard: {
    borderRadius: 16,
    borderWidth: 2,
    padding: 20,
    gap: 10,
    alignItems: 'center',
  },
  profileHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.text,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  profileBadge: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  profileBadgeText: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.onPrimary,
    letterSpacing: 0.3,
  },
  profileScore: {
    fontSize: 13,
    color: theme.subtext,
    fontWeight: '600',
  },
  profileDescription: {
    fontSize: 14,
    color: theme.text,
    lineHeight: 21,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 13,
    color: theme.danger,
    textAlign: 'center',
    backgroundColor: theme.dangerSoft,
    padding: 10,
    borderRadius: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: theme.surfaceRaised,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.text,
  },
  submitBtn: {
    flex: 2,
    padding: 16,
    borderRadius: 12,
    backgroundColor: theme.primary,
    alignItems: 'center',
  },
  submitBtnDisabled: {
    opacity: 0.4,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.onPrimary,
  },
});
