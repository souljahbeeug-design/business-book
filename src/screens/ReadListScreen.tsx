import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors } from '../theme';
import { useUid } from '../context/AuthContext';
import { removeFromReadList, subscribeReadList } from '../services/media';
import { EmptyState, Loading } from '../components/ui';
import type { ReadListEntry, RootStackParamList } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function ReadListScreen() {
  const uid = useUid();
  const navigation = useNavigation<Nav>();
  const [entries, setEntries] = useState<ReadListEntry[] | null>(null);

  useEffect(() => subscribeReadList(uid, setEntries), [uid]);

  if (entries === null) return <Loading />;
  if (entries.length === 0) {
    return (
      <EmptyState
        title="Your read list is empty"
        body="Search for media houses by country or name and add your favourites."
        action={{ label: 'Find media houses', onPress: () => navigation.navigate('Tabs', { screen: 'Search' }) }}
      />
    );
  }

  const confirmRemove = (e: ReadListEntry) =>
    Alert.alert(`Remove ${e.name}?`, 'Its headlines will no longer appear on Today.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeFromReadList(uid, e.id).catch(() => {}) },
    ]);

  return (
    <FlatList
      style={{ backgroundColor: colors.surface }}
      data={entries}
      keyExtractor={(e) => e.id}
      renderItem={({ item }) => (
        <View style={styles.row}>
          <Pressable
            style={styles.rowMain}
            accessibilityRole="button"
            onPress={() => navigation.navigate('MediaHouse', { mediaId: item.id })}
          >
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.meta}>{item.country}</Text>
          </Pressable>
          <Pressable
            onPress={() => confirmRemove(item)}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${item.name} from read list`}
            style={styles.iconButton}
          >
            <Ionicons name="close-circle-outline" size={24} color={colors.muted} />
          </Pressable>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowMain: { flex: 1, paddingVertical: 16, gap: 2 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.muted },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
