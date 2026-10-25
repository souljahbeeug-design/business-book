import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { timeAgo } from '../lib/text';

export function HeadlineRow(props: {
  title: string;
  source?: string;
  summary?: string;
  imageUrl?: string | null;
  publishedAt?: string | null;
  onPress: () => void;
}) {
  const when = timeAgo(props.publishedAt);
  const meta = [props.source, when].filter(Boolean).join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${props.title}${meta ? ', ' + meta : ''}`}
      onPress={props.onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: '#F0F2F5' }]}
    >
      <View style={styles.textCol}>
        {meta ? <Text style={styles.meta}>{meta}</Text> : null}
        <Text style={styles.title} numberOfLines={3}>
          {props.title}
        </Text>
        {props.summary ? (
          <Text style={styles.summary} numberOfLines={2}>
            {props.summary}
          </Text>
        ) : null}
      </View>
      {props.imageUrl ? <Image source={{ uri: props.imageUrl }} style={styles.thumb} accessibilityIgnoresInvertColors /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  textCol: { flex: 1, gap: 4 },
  meta: { fontSize: 12, fontWeight: '700', color: colors.muted },
  title: { fontSize: 16, lineHeight: 21, fontWeight: '700', color: colors.text },
  summary: { fontSize: 14, lineHeight: 19, color: colors.muted },
  thumb: { width: 84, height: 84, borderRadius: 8, backgroundColor: '#E4E1DA' },
});
