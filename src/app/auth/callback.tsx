import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { completeAuthLink } from '../../lib/google-auth';

export default function AuthCallbackScreen() {
  const link = Linking.useLinkingURL();
  const processing = useRef<Promise<boolean> | null>(null);
  const [state, setState] = useState<'checking' | 'recovery' | 'verified' | 'updated' | 'error'>('checking');
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!link) return;
    let active = true;
    // Reuse the pending verification when React re-runs an effect in development.
    processing.current ??= (async () => {
      if (!supabase) throw new Error('The connection is unavailable. Please try again later.');
      const recovery = await completeAuthLink(link);
      if (Platform.OS === 'web') {
        window.history.replaceState(null, '', window.location.pathname);
      }
      return recovery;
    })();
    processing.current.then(recovery => {
      if (active) setState(recovery ? 'recovery' : 'verified');
    }).catch((error: unknown) => {
      if (!active) return;
      setMessage(error instanceof Error ? error.message : 'Unable to verify this link.');
      setState('error');
    });
    return () => { active = false; };
  }, [link]);

  const updatePassword = async () => {
    if (!supabase || busy || state !== 'recovery') return;
    if (password.length < 8) { setMessage('Use at least 8 characters.'); return; }
    if (password !== confirmation) { setMessage('The passwords do not match.'); return; }
    setBusy(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword('');
      setConfirmation('');
      setState('updated');
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Unable to update your password. Please try again.');
    } finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.brand}>AFTER HOURS / ACCOUNT</Text>
          <Text style={styles.title}>{state === 'recovery' ? 'Choose a new password.' : state === 'verified' ? 'Email verified.' : state === 'updated' ? 'Password updated.' : state === 'error' ? 'Link unavailable.' : 'Verifying your link…'}</Text>
          {state === 'checking' ? <ActivityIndicator color="#FF0033" /> : null}
          {message ? <Text style={styles.message} accessibilityRole="alert">{message}</Text> : null}
          {state === 'recovery' ? <>
            <Text style={styles.description}>Use at least 8 characters for your new password.</Text>
            <TextInput accessibilityLabel="New password" placeholder="New password" placeholderTextColor="#AAAAAA" style={styles.input} secureTextEntry autoComplete="new-password" textContentType="newPassword" value={password} onChangeText={setPassword} editable={!busy} />
            <TextInput accessibilityLabel="Confirm new password" placeholder="Confirm new password" placeholderTextColor="#AAAAAA" style={styles.input} secureTextEntry autoComplete="new-password" textContentType="newPassword" value={confirmation} onChangeText={setConfirmation} editable={!busy} />
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy, busy }} disabled={busy} style={styles.button} onPress={updatePassword}>
              {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>UPDATE PASSWORD</Text>}
            </Pressable>
          </> : null}
          {state === 'verified' ? <Text style={styles.description}>Your email is confirmed. Continue to your account.</Text> : null}
          {state === 'updated' ? <Text style={styles.description}>Your new password has been saved.</Text> : null}
          <Pressable accessibilityRole="button" style={styles.back} onPress={() => router.replace('/(tabs)/account')}><Text style={styles.buttonText}>BACK TO ACCOUNT</Text></Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  content: { padding: 24, paddingVertical: 48, gap: 20, flexGrow: 1, justifyContent: 'center' },
  brand: { color: '#FF0033', fontWeight: '800', fontSize: 12 },
  title: { color: '#FFFFFF', fontSize: 32, fontWeight: '800' },
  description: { color: '#AAAAAA', lineHeight: 24 },
  message: { color: '#FF647F', lineHeight: 24 },
  input: { backgroundColor: '#191919', color: '#FFFFFF', borderColor: '#444444', borderWidth: 1, borderRadius: 12, minHeight: 56, padding: 16 },
  button: { backgroundColor: '#FF0033', minHeight: 56, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontWeight: '700' },
  back: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
});
