import React, { useEffect, useState } from 'react';
import { FlatList } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors } from '../theme';
import { useUid } from '../context/AuthContext';
import { subscribeSavedList } from '../services/articles';
import { HeadlineRow } from '../components/HeadlineRow';
import { EmptyState, Loading } from '../components/ui';
import type { RootStackParamList, SavedArticle } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function SavedScreen() {
  const uid = useUid();
  const navigation = useNavigation<Nav>();
  const [items, setItems] = useState<SavedArticle[] | null>(null);

  useEffect(() => subscribeSavedList(uid, setItems), [uid]);

  if (items === null) return <Loading />;
  if (items.length === 0) {
    return (
      <EmptyState title="Nothing saved yet" body="Tap Save under any article to keep it here for later reading and sharing." />
    );
  }
  return (
    <FlatList
      style={{ backgroundColor: colors.surface }}
      data={items}
      keyExtractor={(a) => a.id}
      renderItem={({ item }) => (
        <HeadlineRow
          title={item.title}
          source={item.source}
          publishedAt={item.savedAt?.toISOString() ?? null}
          onPress={() => navigation.navigate('Article', { url: item.url, title: item.title, source: item.source })}
        />
      )}
    />
  );
}
