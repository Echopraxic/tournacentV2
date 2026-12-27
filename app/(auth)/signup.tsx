import { useState, useRef } from 'react';
import {
  View,
  Image,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme, useThemedStyles } from '@/contexts/ThemeContext';
import { ThemeColors, tokens } from '@/constants/tokens';

// Returns age in whole years, or -1 if the date is invalid.
function calculateAge(year: number, month: number, day: number): number {
  if (
    isNaN(year) || isNaN(month) || isNaN(day) ||
    month < 1 || month > 12 ||
    day < 1 || day > 31
  ) return -1;

  const birth = new Date(year, month - 1, day);
  // Guard against JS silently rolling over invalid dates (e.g. Feb 31)
  if (
    birth.getFullYear() !== year ||
    birth.getMonth() !== month - 1 ||
    birth.getDate() !== day
  ) return -1;

  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

export default function SignUp() {
  const { theme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Birthday split into three fields for clean mobile UX
  const [dobMonth, setDobMonth] = useState('');
  const [dobDay, setDobDay] = useState('');
  const [dobYear, setDobYear] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const { signUp } = useAuth();
  const router = useRouter();

  const dayRef = useRef<TextInput>(null);
  const yearRef = useRef<TextInput>(null);

  const handleMonthChange = (v: string) => {
    const digits = v.replace(/\D/g, '').slice(0, 2);
    setDobMonth(digits);
    setError(null);
    // Auto-advance when two digits entered
    if (digits.length === 2) dayRef.current?.focus();
  };

  const handleDayChange = (v: string) => {
    const digits = v.replace(/\D/g, '').slice(0, 2);
    setDobDay(digits);
    setError(null);
    if (digits.length === 2) yearRef.current?.focus();
  };

  const handleYearChange = (v: string) => {
    const digits = v.replace(/\D/g, '').slice(0, 4);
    setDobYear(digits);
    setError(null);
  };

  const handleSignUp = async () => {
    setError(null);

    if (!displayName.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Please fill in all fields.');
      return;
    }

    if (!dobMonth || !dobDay || !dobYear || dobYear.length < 4) {
      setError('Please enter your complete date of birth.');
      return;
    }

    const month = parseInt(dobMonth, 10);
    const day = parseInt(dobDay, 10);
    const year = parseInt(dobYear, 10);
    const age = calculateAge(year, month, day);

    if (age === -1) {
      setError('Please enter a valid date of birth.');
      return;
    }

    if (age < 13) {
      setError('You must be at least 13 years old to create an account.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    const isoDate = `${dobYear}-${dobMonth.padStart(2, '0')}-${dobDay.padStart(2, '0')}`;

    setLoading(true);
    try {
      const { needsConfirmation } = await signUp(
        email.trim().toLowerCase(),
        password,
        displayName.trim(),
        isoDate
      );
      if (needsConfirmation) {
        // Email confirmation is required — there's no session yet, so show a
        // confirmation prompt instead of navigating into the (session-gated) app.
        setConfirmationSent(true);
      } else {
        router.replace('/(tabs)');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (confirmationSent) {
    return (
      <View style={[styles.container, styles.content]}>
        <View style={styles.header}>
          <Text style={styles.title}>Check Your Email</Text>
          <Text style={[styles.subtitle, { textAlign: 'center', lineHeight: 22 }]}>
            We sent a confirmation link to {email.trim().toLowerCase()}. Tap it to verify
            your account, then sign in.
          </Text>
        </View>
        <TouchableOpacity style={styles.button} onPress={() => router.replace('/(auth)/login')}>
          <Text style={styles.buttonText}>Back to Sign In</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <View style={styles.header}>
            <Image
              source={require('../../assets/images/Tournacent logo.png')}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Tournacent"
            />
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>Join the financial challenge</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Display Name</Text>
              <TextInput
                style={styles.input}
                placeholder="John Doe"
                value={displayName}
                onChangeText={v => { setDisplayName(v); setError(null); }}
                placeholderTextColor={theme.subtext}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                placeholder="your@email.com"
                value={email}
                onChangeText={v => { setEmail(v); setError(null); }}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholderTextColor={theme.subtext}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Date of Birth</Text>
              <Text style={styles.sublabel}>You must be 13 or older to use Tournacent.</Text>
              <View style={styles.dobRow}>
                <View style={styles.dobFieldWrap}>
                  <Text style={styles.dobFieldLabel}>MM</Text>
                  <TextInput
                    style={styles.dobInput}
                    value={dobMonth}
                    onChangeText={handleMonthChange}
                    placeholder="MM"
                    placeholderTextColor={theme.subtext}
                    keyboardType="number-pad"
                    maxLength={2}
                    returnKeyType="next"
                    onSubmitEditing={() => dayRef.current?.focus()}
                  />
                </View>

                <Text style={styles.dobSep}>/</Text>

                <View style={styles.dobFieldWrap}>
                  <Text style={styles.dobFieldLabel}>DD</Text>
                  <TextInput
                    ref={dayRef}
                    style={styles.dobInput}
                    value={dobDay}
                    onChangeText={handleDayChange}
                    placeholder="DD"
                    placeholderTextColor={theme.subtext}
                    keyboardType="number-pad"
                    maxLength={2}
                    returnKeyType="next"
                    onSubmitEditing={() => yearRef.current?.focus()}
                  />
                </View>

                <Text style={styles.dobSep}>/</Text>

                <View style={[styles.dobFieldWrap, styles.dobYearWrap]}>
                  <Text style={styles.dobFieldLabel}>YYYY</Text>
                  <TextInput
                    ref={yearRef}
                    style={styles.dobInput}
                    value={dobYear}
                    onChangeText={handleYearChange}
                    placeholder="YYYY"
                    placeholderTextColor={theme.subtext}
                    keyboardType="number-pad"
                    maxLength={4}
                    returnKeyType="next"
                  />
                </View>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                value={password}
                onChangeText={v => { setPassword(v); setError(null); }}
                secureTextEntry
                placeholderTextColor={theme.subtext}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Confirm Password</Text>
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                value={confirmPassword}
                onChangeText={v => { setConfirmPassword(v); setError(null); }}
                secureTextEntry
                placeholderTextColor={theme.subtext}
              />
            </View>

            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <View style={styles.consent}>
              <Text style={styles.consentText}>By creating an account you agree to our </Text>
              <TouchableOpacity onPress={() => Linking.openURL('https://tournacent.com/terms')}>
                <Text style={styles.consentLink}>Terms of Service</Text>
              </TouchableOpacity>
              <Text style={styles.consentText}> and </Text>
              <TouchableOpacity onPress={() => Linking.openURL('https://tournacent.com/privacy')}>
                <Text style={styles.consentLink}>Privacy Policy</Text>
              </TouchableOpacity>
              <Text style={styles.consentText}>.</Text>
            </View>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleSignUp}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading ? 'Creating account…' : 'Create Account'}
              </Text>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
                <Text style={styles.link}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (theme: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 96,
    height: 96,
    marginBottom: 12,
  },
  title: {
    fontSize: 36,
    fontFamily: tokens.fonts.display,
    color: theme.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: theme.subtext,
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.text,
  },
  sublabel: {
    fontSize: 12,
    color: theme.subtext,
    marginBottom: 2,
  },
  input: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: theme.text,
  },
  dobRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  dobFieldWrap: {
    alignItems: 'center',
    flex: 1,
  },
  dobYearWrap: {
    flex: 1.6,
  },
  dobFieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.subtext,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  dobInput: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: theme.text,
    textAlign: 'center',
    width: '100%',
  },
  dobSep: {
    fontSize: 20,
    color: theme.subtext,
    fontWeight: '300',
    paddingBottom: 12,
  },
  errorBox: {
    backgroundColor: theme.dangerSoft,
    borderRadius: 8,
    padding: 12,
  },
  errorText: {
    fontSize: 14,
    color: theme.danger,
    textAlign: 'center',
    lineHeight: 20,
  },
  button: {
    backgroundColor: theme.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: theme.onPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
  footerText: {
    fontSize: 14,
    color: theme.subtext,
  },
  link: {
    fontSize: 14,
    color: theme.primary,
    fontWeight: '600',
  },
  consent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentText: {
    fontSize: 12,
    color: theme.subtext,
    lineHeight: 18,
  },
  consentLink: {
    fontSize: 12,
    color: theme.primary,
    lineHeight: 18,
    textDecorationLine: 'underline',
  },
});
