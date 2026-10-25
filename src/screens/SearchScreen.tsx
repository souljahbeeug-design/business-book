import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, radius } from '../theme';
import { useUid } from '../context/AuthContext';
import { addToReadList, loadMediaHouses, removeFromReadList, subscribeReadList } from '../services/media';
import { matchesQuery } from '../lib/text';
import { Loading } from '../components/ui';
import type { MediaHouse, RootStackParamList } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function SearchScreen() {
  const uid = useUid();
  const navigation = useNavigation<Nav>();
  const [houses, setHouses] = useState<MediaHouse[] | null>(null);
  const [inList, setInList] = useState<Set<string>>(new Set());
  const [q, setQ] = useState('');

  useEffect(() => {
    loadMediaHouses().then(setHouses);
  }, []);
  useEffect(() => subscribeReadList(uid, (entries) => setInList(new Set(entries.map((e) => e.id)))), [uid]);

  const results = useMemo(() => (houses ?? []).filter((m) => matchesQuery(m, q)), [houses, q]);

  const toggle = (m: MediaHouse) => {
    const p = inList.has(m.id) ? removeFromReadList(uid, m.id) : addToReadList(uid, m);
    p.catch(() => Alert.alert('Could not update your read list', 'Check your connection and try again.'));
  };

  return (
    <View style={styles.screen}>
      <View style={styles.searchBox}>
        <Ionicons name="search" size={20} color={colors.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search by country or name, e.g. Belgium"
          placeholderTextColor="#8A919E"
          accessibilityLabel="Search media houses by country or name"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={styles.searchInput}
        />
      </View>
      {houses === null ? (
        <Loading />
      ) : (
        <FlatList
          data={results}
          keyExtractor={(m) => m.id}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Text style={styles.empty}>No media houses match “{q}”.</Text>}
          renderItem={({ item }) => {
            const added = inList.has(item.id);
            return (
              <View style={styles.row}>
                <Pressable
                  style={styles.rowMain}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name}, ${item.country}`}
                  onPress={() => navigation.navigate('MediaHouse', { mediaId: item.id })}
                >
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.meta}>
                    {item.country}
                    {item.paywall ? ' · Subscription' : ''}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => toggle(item)}
                  accessibilityRole="button"
                  accessibilityLabel={added ? `Remove ${item.name} from read list` : `Add ${item.name} to read list`}
                  style={[styles.addButton, added && styles.addButtonOn]}
                >
                  <Ionicons name={added ? 'checkmark' : 'add'} size={18} color={added ? '#FFFFFF' : colors.navy} />
                  <Text style={[styles.addLabel, added && { color: '#FFFFFF' }]}>{added ? 'In list' : 'Add'}</Text>
                </Pressable>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 16,
    paddingHorizontal: 14,
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#C9CFD8',
    backgroundColor: colors.inputBg,
  },
  searchInput: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 10 },
  empty: { textAlign: 'center', color: colors.muted, padding: 32, fontSize: 15 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowMain: { flex: 1, paddingVertical: 14, gap: 2 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.muted },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.navy,
  },
  addButtonOn: { backgroundColor: colors.navy },
  addLabel: { fontSize: 13, fontWeight: '700', color: colors.navy },
});
