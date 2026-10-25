import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme';
import { HIDE_AFTER_REPORTS } from '../config';
import { useAuth, useUid } from '../context/AuthContext';
import { addComment, blockUser, deleteComment, reportComment, subscribeComments } from '../services/articles';
import { timeAgo } from '../lib/text';
import type { ArticleRef, Comment } from '../types';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || 'R';
}

const TINTS = ['#FCE3BC', '#D6E4FF', '#D3F0E6', '#F4D9E4', '#E2DCF7'];
function tintFor(uid: string): string {
  let h = 0;
  for (let i = 0; i < uid.length; i++) h = (h * 31 + uid.charCodeAt(i)) >>> 0;
  return TINTS[h % TINTS.length];
}

export function CommentsSheet(props: { visible: boolean; onClose: () => void; article: ArticleRef; count: number }) {
  const uid = useUid();
  const { profile } = useAuth();
  const insets = useSafeAreaInsets();
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    if (!props.visible) return;
    setError(null);
    return subscribeComments(props.article.url, setComments, () =>
      setError('Comments could not be loaded. Check your connection.'),
    );
  }, [props.visible, props.article.url]);

  const blocked = profile?.blocked;
  const visibleComments = useMemo(() => {
    const blockedSet = new Set(blocked ?? []);
    return (comments ?? []).filter((c) => !blockedSet.has(c.uid) && (c.uid === uid || c.reportCount < HIDE_AFTER_REPORTS));
  }, [comments, blocked, uid]);

  const post = async () => {
    if (!draft.trim() || posting) return;
    setPosting(true);
    try {
      await addComment(uid, profile, props.article, draft);
      setDraft('');
    } catch {
      Alert.alert('Comment not posted', 'Check your connection and try again.');
    } finally {
      setPosting(false);
    }
  };

  const openActions = (c: Comment) => {
    if (c.uid === uid) {
      Alert.alert('Your comment', undefined, [
        {
          text: 'Delete comment',
          style: 'destructive',
          onPress: () => deleteComment(props.article.url, c.id).catch(() => Alert.alert('Could not delete', 'Try again.')),
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }
    Alert.alert(c.name, undefined, [
      {
        text: 'Report comment',
        onPress: () =>
          reportComment(uid, props.article.url, c.id)
            .then(() => Alert.alert('Thanks for reporting', 'We’ll review this comment.'))
            .catch(() => Alert.alert('Could not report', 'Try again.')),
      },
      {
        text: `Block ${c.name}`,
        style: 'destructive',
        onPress: () => blockUser(uid, c.uid).catch(() => Alert.alert('Could not block', 'Try again.')),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <Modal visible={props.visible} animationType="slide" transparent onRequestClose={props.onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={props.onClose} accessibilityLabel="Close comments" />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.sheetWrap}>
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <View style={styles.grabber} />
            <View style={styles.headerRow}>
              <Text style={styles.title} accessibilityRole="header">
                Comments
              </Text>
              <View style={styles.countPill}>
                <Text style={styles.countText}>{props.count}</Text>
              </View>
              <View style={{ flex: 1 }} />
              <Pressable
                onPress={props.onClose}
                accessibilityRole="button"
                accessibilityLabel="Hide comments"
                style={styles.iconButton}
              >
                <Ionicons name="remove" size={26} color={colors.navy} />
              </Pressable>
            </View>

            {comments === null && !error ? (
              <ActivityIndicator style={{ flex: 1 }} color={colors.navy} />
            ) : error ? (
              <Text style={[styles.empty, { flex: 1 }]}>{error}</Text>
            ) : (
              <FlatList
                style={{ flex: 1 }}
                data={visibleComments}
                keyExtractor={(c) => c.id}
                contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 12, gap: 18 }}
                ListEmptyComponent={<Text style={styles.empty}>No comments yet. Share your view first.</Text>}
                renderItem={({ item }) => (
                  <View style={styles.comment}>
                    <View style={[styles.avatar, { backgroundColor: tintFor(item.uid) }]}>
                      <Text style={styles.avatarText}>{initials(item.name)}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={styles.byline}>
                        <Text style={styles.name}>{item.name}</Text>
                        {[item.country, timeAgo(item.createdAt?.toISOString() ?? null)]
                          .filter(Boolean)
                          .map((s) => ` · ${s}`)
                          .join('')}
                      </Text>
                      <Text style={styles.body}>{item.text}</Text>
                    </View>
                    <Pressable
                      onPress={() => openActions(item)}
                      accessibilityRole="button"
                      accessibilityLabel={item.uid === uid ? 'Options for your comment' : `Report or block ${item.name}`}
                      style={styles.moreButton}
                    >
                      <Ionicons name="ellipsis-horizontal" size={18} color={colors.muted} />
                    </Pressable>
                  </View>
                )}
              />
            )}

            <View style={styles.composer}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Add your view…"
                placeholderTextColor="#8A919E"
                accessibilityLabel="Write a comment"
                multiline
                maxLength={2000}
                style={styles.input}
              />
              <Pressable
                onPress={post}
                accessibilityRole="button"
                accessibilityLabel="Post comment"
                accessibilityState={{ disabled: !draft.trim() || posting }}
                style={[styles.send, (!draft.trim() || posting) && { opacity: 0.5 }]}
              >
                {posting ? (
                  <ActivityIndicator color={colors.navy} />
                ) : (
                  <Ionicons name="arrow-forward" size={22} color={colors.navy} />
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(18,35,61,0.5)', justifyContent: 'flex-end' },
  sheetWrap: { height: '80%' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    flex: 1,
  },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: 8 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 20, paddingRight: 8, paddingVertical: 6 },
  title: { fontSize: 19, fontWeight: '800', color: colors.navy },
  countPill: { backgroundColor: '#EEF1F5', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  countText: { fontSize: 12, fontWeight: '700', color: colors.navy },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 15, padding: 32 },
  comment: { flexDirection: 'row', gap: 12 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 13, fontWeight: '800', color: colors.navy },
  byline: { fontSize: 13, color: colors.muted },
  name: { fontWeight: '800', color: colors.navy },
  body: { fontSize: 15, lineHeight: 21, color: colors.text },
  moreButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', marginTop: -6 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.track,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#C9CFD8',
    backgroundColor: colors.inputBg,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 15,
    color: colors.text,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default CommentsSheet;
