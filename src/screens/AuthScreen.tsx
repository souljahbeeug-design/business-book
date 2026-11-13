import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { contact, links } from '../config';
import { Field, PrimaryButton, TextButton } from '../components/ui';
import { friendlyAuthError, resetPassword, signIn, signUp } from '../services/auth';
import { birthdateError, emailError } from '../lib/text';

/** Must match the Privacy Policy and Terms (section 9 / Your account). */
const MIN_AGE = 18;

type Mode = 'signIn' | 'signUp';

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>('signIn');
  const [name, setName] = useState('');
  const [country, setCountry] = useState('');
  const [phone, setPhone] = useState('');
  const [birthdate, setBirthdate] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const validate = (): boolean => {
    const e: Record<string, string | null> = { email: emailError(email) };
    if (password.length < 8) e.password = 'Use at least 8 characters.';
    if (mode === 'signUp') {
      if (!name.trim()) e.name = 'Enter your name.';
      if (!country.trim()) e.country = 'Enter your country.';
      if (phone.trim() && !/^\+?[0-9 ()-]{7,20}$/.test(phone.trim()))
        e.phone = 'Enter a valid phone number, e.g. +256 700 000000.';
      e.birthdate = birthdateError(birthdate, MIN_AGE);
      if (!agreed) e.agreed = 'Please accept the terms to continue.';
    }
    setErrors(e);
    return Object.values(e).every((v) => !v);
  };

  const submit = async () => {
    setFormError(null);
    if (!validate()) return;
    setBusy(true);
    try {
      if (mode === 'signIn') await signIn(email, password);
      else await signUp({ name, country, phone, birthdate, email, password });
    } catch (e) {
      setFormError(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    const err = emailError(email);
    if (err) {
      setErrors({ email: 'Enter your email above, then tap "Forgot password" again.' });
      return;
    }
    try {
      await resetPassword(email);
      Alert.alert('Check your email', 'If an account exists for this address, we sent a link to reset your password.');
    } catch (e) {
      setFormError(friendlyAuthError(e));
    }
  };

  const openDoc = (url: string) => {
    if (url) WebBrowser.openBrowserAsync(url).catch(() => {});
  };

  const showContact = () =>
    Alert.alert(
      'Contact us',
      `Business Book\nPhone: ${contact.phoneDisplay}\n\nDeveloper: ${contact.developer}\n${contact.operators}\n${contact.address}`,
      [
        { text: 'Close', style: 'cancel' },
        { text: 'Call', onPress: () => Linking.openURL(`tel:${contact.phoneDial}`).catch(() => {}) },
      ],
    );

  const isSignUp = mode === 'signUp';

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.brand}>BUSINESS BOOK</Text>
        <Text style={styles.headline}>{isSignUp ? 'Create your account' : 'Welcome back'}</Text>
        <Text style={styles.sub}>World news from the media houses you choose, with a community to discuss it.</Text>

        <View style={styles.card}>
          {isSignUp ? (
            <>
              <Field
                label="Full name"
                value={name}
                onChangeText={setName}
                autoComplete="name"
                textContentType="name"
                error={errors.name}
              />
              <Field
                label="Country"
                value={country}
                onChangeText={setCountry}
                autoComplete="country"
                textContentType="countryName"
                error={errors.country}
              />
              <Field
                label="Phone number (optional)"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                placeholder="+256 700 000000"
                error={errors.phone}
              />
              <Field
                label="Birthdate"
                value={birthdate}
                onChangeText={setBirthdate}
                placeholder="YYYY-MM-DD"
                keyboardType="numbers-and-punctuation"
                maxLength={10}
                error={errors.birthdate}
              />
            </>
          ) : null}
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            error={errors.email}
          />
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            textContentType={isSignUp ? 'newPassword' : 'password'}
            error={errors.password}
          />

          {isSignUp ? (
            <View>
              <Pressable
                onPress={() => setAgreed(!agreed)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: agreed }}
                style={styles.agreeRow}
              >
                <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={24} color={colors.navy} />
                <Text style={styles.agreeText}>
                  I agree to the{' '}
                  <Text style={styles.link} onPress={() => openDoc(links.terms)}>
                    Terms of Use
                  </Text>{' '}
                  and{' '}
                  <Text style={styles.link} onPress={() => openDoc(links.privacy)}>
                    Privacy Policy
                  </Text>
                  , including the rules for comments.
                </Text>
              </Pressable>
              {errors.agreed ? <Text style={styles.error}>{errors.agreed}</Text> : null}
            </View>
          ) : null}

          {formError ? <Text style={styles.formError}>{formError}</Text> : null}

          <PrimaryButton label={isSignUp ? 'Create account' : 'Sign in'} onPress={submit} busy={busy} />
          {!isSignUp ? <TextButton label="Forgot password?" onPress={forgot} /> : null}
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.switchText}>{isSignUp ? 'Already have an account?' : 'New to Business Book?'}</Text>
          <TextButton
            label={isSignUp ? 'Sign in' : 'Create an account'}
            onPress={() => {
              setMode(isSignUp ? 'signIn' : 'signUp');
              setErrors({});
              setFormError(null);
            }}
            color={colors.accent}
          />
        </View>

        <View style={styles.contactRow}>
          <TextButton label={`Contact us: ${contact.phoneDisplay}`} onPress={showContact} color={colors.onNavyMuted} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy },
  content: { paddingHorizontal: 20, gap: 10 },
  brand: { fontSize: 12, fontWeight: '800', letterSpacing: 1.8, color: colors.accent },
  headline: { fontSize: 30, fontWeight: '800', color: '#FFFFFF' },
  sub: { fontSize: 15, lineHeight: 22, color: colors.onNavyMuted, marginBottom: 12 },
  card: { backgroundColor: colors.surface, borderRadius: 20, padding: 20, gap: 14 },
  agreeRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 4 },
  agreeText: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.text },
  link: { color: colors.navy, fontWeight: '700', textDecorationLine: 'underline' },
  error: { color: colors.danger, fontSize: 13, marginTop: 4 },
  formError: { color: colors.danger, fontSize: 14, fontWeight: '600' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' },
  contactRow: { alignItems: 'center' },
  switchText: { color: colors.onNavyMuted, fontSize: 15 },
});
