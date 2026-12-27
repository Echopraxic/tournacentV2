import { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { supabase } from '@/lib/supabase';
import { useTheme, useThemedStyles } from '@/contexts/ThemeContext';
import { ThemeColors, tokens } from '@/constants/tokens';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TextTask {
  id: string;
  title: string;
  description: string;
  points: number;
}

interface TextEntryModalProps {
  visible: boolean;
  task: TextTask | null;
  challengeId: string;
  userId: string;
  totalPoints: number;
  onClose: () => void;
  onComplete: (points: number) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseMinWords(description: string): number {
  const match = description.match(/(\d+)\+?\s*words?/i);
  return match ? parseInt(match[1], 10) : 0;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// ─── TextEntryModal ───────────────────────────────────────────────────────────

export function TextEntryModal({
  visible,
  task,
  challengeId,
  userId,
  totalPoints,
  onClose,
  onComplete,
}: TextEntryModalProps) {
  const { theme } = useTheme();
  const s = useThemedStyles(makeStyles);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const minWords = task ? parseMinWords(task.description) : 0;
  const words = countWords(text);
  const hasMinWords = minWords === 0 || words >= minWords;
  const canSubmit = text.trim().length > 0 && hasMinWords;

  const wordCountColor = () => {
    if (minWords === 0) return theme.subtext;
    if (words >= minWords) return theme.primary;
    if (words >= minWords * 0.75) return theme.text;
    return theme.subtext;
  };

  const handleClose = () => {
    setText('');
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!task || !canSubmit || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const { error: textErr } = await supabase.from('task_text_submissions').insert({
        user_id: userId,
        task_id: task.id,
        challenge_id: challengeId,
        content: text.trim(),
        word_count: words,
      });
      if (textErr) throw textErr;

      // Completion + scoring are server-authoritative (complete-task verifies
      // the submission exists and the points trigger derives the score).
      const { data: result, error: fnErr } = await supabase.functions.invoke('complete-task', {
        body: { task_id: task.id },
      });
      if (fnErr) throw fnErr;
      if (!result?.success) { setError(result?.message || 'Could not complete task'); return; }

      setText('');
      onComplete(task.points);
    } catch (err: any) {
      setError(err.message || 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  if (!task) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={s.overlay}>
          <View style={s.sheet}>
            <View style={s.header}>
              <Text style={s.title}>{task.title}</Text>
              <Text style={s.desc}>{task.description}</Text>
            </View>

            <ScrollView
              contentContainerStyle={s.body}
              keyboardShouldPersistTaps="handled"
            >
              <TextInput
                style={s.textArea}
                value={text}
                onChangeText={setText}
                placeholder="Start typing here…"
                placeholderTextColor={theme.subtext}
                multiline
                textAlignVertical="top"
                autoFocus
              />

              {/* Word count row */}
              <View style={s.wordCountRow}>
                <Text style={[s.wordCount, { color: wordCountColor() }]}>
                  {words} {words === 1 ? 'word' : 'words'}
                  {minWords > 0 && ` / ${minWords} minimum`}
                  {minWords > 0 && words >= minWords ? ' ✓' : ''}
                </Text>
              </View>

              {error && <Text style={s.errorText}>{error}</Text>}

              <View style={s.buttonRow}>
                <TouchableOpacity style={s.cancelBtn} onPress={handleClose}>
                  <Text style={s.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.submitBtn, (!canSubmit || submitting) && s.submitBtnDisabled]}
                  onPress={handleSubmit}
                  disabled={!canSubmit || submitting}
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
    maxHeight: '90%',
  },
  header: {
    padding: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    gap: 4,
  },
  title: {
    fontSize: 20,
    fontFamily: tokens.fonts.display,
    color: theme.text,
  },
  desc: {
    fontSize: 14,
    color: theme.subtext,
    lineHeight: 20,
  },
  body: {
    padding: 20,
    gap: 12,
    paddingBottom: 40,
  },
  textArea: {
    borderWidth: 1,
    borderColor: theme.borderStrong,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: theme.text,
    backgroundColor: theme.background,
    minHeight: 200,
    lineHeight: 22,
  },
  wordCountRow: {
    alignItems: 'flex-end',
    marginTop: -4,
  },
  wordCount: {
    fontSize: 13,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 13,
    color: theme.danger,
    backgroundColor: theme.dangerSoft,
    padding: 10,
    borderRadius: 8,
    textAlign: 'center',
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
