import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors } from '../theme';
import { useUid } from '../context/AuthContext';
import { loadMediaHouses, subscribeReadList } from '../services/media';
import { mergedHeadlines, type Headline } from '../services/feeds';
import { HeadlineRow } from '../components/HeadlineRow';
import { EmptyState, Loading } from '../components/ui';
import type { MediaHouse, ReadListEntry, RootStackParamList } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function TodayScreen() {
  const uid = useUid();
  const navigation = useNavigation<Nav>();
  const [readList, setReadList] = useState<ReadListEntry[] | null>(null);
  const [houses, setHouses] = useState<MediaHouse[]>([]);
  const [headlines, setHeadlines] = useState<Headline[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => subscribeReadList(uid, setReadList), [uid]);

  const load = useCallback(
    async (force: boolean) => {
      if (!readList) return;
      const all = await loadMediaHouses();
      const ids = new Set(readList.map((r) => r.id));
      const chosen = all.filter((m) => ids.has(m.id));
      setHouses(chosen);
      setHeadlines(await mergedHeadlines(chosen, force));
    },
    [readList],
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await load(true);
    } finally {
      setRefreshing(false);
    }
  };

  if (readList === null) return <Loading />;
  if (readList.length === 0) {
    return (
      <EmptyState
        title="Choose your media houses"
        body="Add the news sources you trust to your read list. Their headlines will appear here every day."
        action={{ label: 'Find media houses', onPress: () => navigation.navigate('Tabs', { screen: 'Search' }) }}
      />
    );
  }
  if (headlines === null) return <Loading />;

  const websiteOnly = houses.filter((h) => !h.feedUrl);

  return (
    <FlatList
      style={{ backgroundColor: colors.surface }}
      data={headlines}
      keyExtractor={(h) => h.url}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.navy} />}
      ListHeaderComponent={
        websiteOnly.length > 0 ? (
          <View style={styles.websites}>
            <Text style={styles.websitesLabel}>Open their front page</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
            >
              {websiteOnly.map((h) => (
                <Pressable
                  key={h.id}
                  style={styles.chip}
                  accessibilityRole="button"
                  onPress={() => navigation.navigate('Article', { url: h.website, title: h.name, source: h.name })}
                >
                  <Text style={styles.chipText}>{h.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null
      }
      ListEmptyComponent={
        <EmptyState
          title="No headlines right now"
          body="Pull down to try again. Media houses without a news feed are listed above; tap one to open its front page."
        />
      }
      renderItem={({ item }) => (
        <HeadlineRow
          title={item.title}
          source={item.source}
          summary={item.summary}
          imageUrl={item.imageUrl}
          publishedAt={item.publishedAt}
          onPress={() => navigation.navigate('Article', { url: item.url, title: item.title, source: item.source })}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  websites: { paddingVertical: 12, gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  websitesLabel: { paddingHorizontal: 16, fontSize: 12, fontWeight: '800', letterSpacing: 0.8, color: colors.muted },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  chipText: { fontSize: 14, fontWeight: '700', color: colors.navy },
});
