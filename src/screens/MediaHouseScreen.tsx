import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors } from '../theme';
import { useUid } from '../context/AuthContext';
import { addToReadList, findMediaHouse, loadMediaHouses, removeFromReadList, subscribeReadList } from '../services/media';
import { headlinesFor, type Headline } from '../services/feeds';
import { HeadlineRow } from '../components/HeadlineRow';
import { Loading } from '../components/ui';
import type { MediaHouse, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'MediaHouse'>;

export default function MediaHouseScreen({ route, navigation }: Props) {
  const uid = useUid();
  const [house, setHouse] = useState<MediaHouse | undefined>(findMediaHouse(route.params.mediaId));
  const [items, setItems] = useState<Headline[] | null>(null);
  const [feedFailed, setFeedFailed] = useState(false);
  const [inList, setInList] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!house) loadMediaHouses().then(() => setHouse(findMediaHouse(route.params.mediaId)));
  }, [house, route.params.mediaId]);

  useEffect(
    () => subscribeReadList(uid, (entries) => setInList(entries.some((e) => e.id === route.params.mediaId))),
    [uid, route.params.mediaId],
  );

  const load = useCallback(
    async (force: boolean) => {
      if (!house) return;
      setFeedFailed(false);
      try {
        setItems(await headlinesFor(house, force));
      } catch {
        setItems([]);
        setFeedFailed(true);
      }
    },
    [house],
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const toggle = useCallback(() => {
    if (!house) return;
    const p = inList ? removeFromReadList(uid, house.id) : addToReadList(uid, house);
    p.catch(() => Alert.alert('Could not update your read list', 'Check your connection and try again.'));
  }, [house, inList, uid]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: house?.name ?? '',
      headerRight: () => (
        <Pressable
          onPress={toggle}
          accessibilityRole="button"
          accessibilityLabel={inList ? 'Remove from read list' : 'Add to read list'}
          hitSlop={8}
          style={{ minHeight: 44, justifyContent: 'center' }}
        >
          <Ionicons name={inList ? 'star' : 'star-outline'} size={24} color={colors.accent} />
        </Pressable>
      ),
    });
  }, [navigation, house, inList, toggle]);

  if (!house || items === null) return <Loading />;

  const openFrontPage = () => navigation.navigate('Article', { url: house.website, title: house.name, source: house.name });

  return (
    <FlatList
      style={{ backgroundColor: colors.surface }}
      data={items}
      keyExtractor={(h) => h.url}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load(true);
            setRefreshing(false);
          }}
          tintColor={colors.navy}
        />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.meta}>
            {house.country}
            {house.paywall ? ' · Some stories need a subscription' : ''}
          </Text>
          <Pressable style={styles.frontPage} onPress={openFrontPage} accessibilityRole="button">
            <Ionicons name="globe-outline" size={20} color={colors.navy} />
            <Text style={styles.frontPageText}>Open {house.name} front page</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        </View>
      }
      ListEmptyComponent={
        <Text style={styles.empty}>
          {!house.feedUrl
            ? 'This media house doesn’t offer a headline feed. Open its front page above to read in the app.'
            : feedFailed
              ? 'Headlines could not be loaded right now. Pull down to try again, or open the front page.'
              : 'No headlines right now.'}
        </Text>
      }
      renderItem={({ item }) => (
        <HeadlineRow
          title={item.title}
          summary={item.summary}
          imageUrl={item.imageUrl}
          publishedAt={item.publishedAt}
          onPress={() => navigation.navigate('Article', { url: item.url, title: item.title, source: house.name })}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  header: { padding: 16, gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  meta: { fontSize: 13, color: colors.muted },
  frontPage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  frontPageText: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.navy },
  empty: { textAlign: 'center', color: colors.muted, padding: 32, fontSize: 15, lineHeight: 22 },
});
