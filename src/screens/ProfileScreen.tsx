import React, { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors } from '../theme';
import { links } from '../config';
import { useAuth } from '../context/AuthContext';
import { deleteAccount, friendlyAuthError, signOut } from '../services/auth';
import { PrimaryButton, TextButton } from '../components/ui';
import type { RootStackParamList } from '../types';

function Row(props: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  const tint = props.danger ? colors.danger : colors.navy;
  return (
    <Pressable style={styles.row} onPress={props.onPress} accessibilityRole="button">
      <Ionicons name={props.icon} size={22} color={tint} />
      <Text style={[styles.rowLabel, { color: tint }]}>{props.label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { user, profile } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = (url: string) => {
    if (url) WebBrowser.openBrowserAsync(url).catch(() => {});
    else Alert.alert('Not set up yet', 'Add this page address to the .env file (see DEPLOY.md).');
  };

  const confirmDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(password);
      // onAuthStateChanged returns the app to the sign-in screen.
    } catch (e) {
      setError(friendlyAuthError(e));
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View style={styles.card}>
        <Text style={styles.name}>{profile?.name || user?.displayName || 'Reader'}</Text>
        <Text style={styles.detail}>{user?.email}</Text>
        {profile?.country ? <Text style={styles.detail}>{profile.country}</Text> : null}
        {profile?.phone ? <Text style={styles.detail}>{profile.phone}</Text> : null}
      </View>

      <View style={styles.card}>
        <Row icon="call-outline" label="Contact us" onPress={() => navigation.navigate('Contact')} />
        <Row icon="document-text-outline" label="Terms of Use" onPress={() => open(links.terms)} />
        <Row icon="shield-checkmark-outline" label="Privacy Policy" onPress={() => open(links.privacy)} />
        <Row
          icon="log-out-outline"
          label="Sign out"
          onPress={() =>
            Alert.alert('Sign out?', undefined, [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Sign out', onPress: () => signOut().catch(() => {}) },
            ])
          }
        />
        <Row icon="trash-outline" label="Delete account" danger onPress={() => setDeleteOpen(true)} />
      </View>

      <Text style={styles.version}>Business Book {Constants.expoConfig?.version ?? ''}</Text>

      <Modal visible={deleteOpen} transparent animationType="fade" onRequestClose={() => setDeleteOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Delete your account?</Text>
            <Text style={styles.dialogBody}>
              This permanently deletes your profile, read list, saved articles and comments. It can't be undone. Enter your
              password to confirm.
            </Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Password"
              placeholderTextColor="#8A919E"
              accessibilityLabel="Password"
              style={styles.input}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <PrimaryButton label="Delete my account" onPress={confirmDelete} busy={busy} disabled={!password} />
            <TextButton
              label="Cancel"
              onPress={() => {
                setDeleteOpen(false);
                setPassword('');
                setError(null);
              }}
            />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ground },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, gap: 4 },
  name: { fontSize: 20, fontWeight: '800', color: colors.navy, marginBottom: 4 },
  detail: { fontSize: 15, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  rowLabel: { flex: 1, fontSize: 16, fontWeight: '600' },
  version: { textAlign: 'center', color: colors.muted, fontSize: 13 },
  backdrop: { flex: 1, backgroundColor: 'rgba(18,35,61,0.5)', justifyContent: 'center', padding: 24 },
  dialog: { backgroundColor: colors.surface, borderRadius: 20, padding: 20, gap: 12 },
  dialogTitle: { fontSize: 19, fontWeight: '800', color: colors.navy },
  dialogBody: { fontSize: 15, lineHeight: 22, color: colors.text },
  input: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#C9CFD8',
    backgroundColor: colors.inputBg,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.text,
  },
  error: { color: colors.danger, fontSize: 14 },
});
