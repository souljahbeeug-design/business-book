import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Linking, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors } from '../theme';
import { links } from '../config';
import { useUid } from '../context/AuthContext';
import { registerRead, setSaved, subscribeIsSaved, subscribeStats } from '../services/articles';
import { CommentsSheet } from '../components/CommentsSheet';
import { compactNumber, hostOf } from '../lib/text';
import type { ArticleStats, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Article'>;

export default function ArticleScreen({ route, navigation }: Props) {
  const article = route.params;
  const uid = useUid();
  const insets = useSafeAreaInsets();
  const webRef = useRef<WebView>(null);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const [stats, setStats] = useState<ArticleStats>({ readerCount: 0, commentCount: 0 });
  const [saved, setSavedState] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);

  useEffect(() => {
    registerRead(uid, article).catch(() => {
      /* counting is best-effort; reading still works offline */
    });
  }, [uid, article.url]);

  useEffect(() => subscribeStats(article.url, setStats), [article.url]);
  useEffect(() => subscribeIsSaved(uid, article.url, setSavedState), [uid, article.url]);

  // Android back button steps back inside the publisher's page before leaving the article.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack) {
        webRef.current?.goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [canGoBack]);

  const toggleSave = useCallback(() => {
    const next = !saved;
    setSavedState(next);
    setSaved(uid, article, next).catch(() => {
      setSavedState(!next);
      Alert.alert('Could not save', 'Check your connection and try again.');
    });
  }, [saved, uid, article]);

  const share = useCallback(async () => {
    const invite = links.invite
      ? `Read it and join the discussion on Business Book: ${links.invite}`
      : 'Read it and join the discussion on Business Book.';
    try {
      await Share.share({ message: `${article.title}\n(${article.source})\n\n${invite}` });
    } catch {
      /* the person closed the share sheet */
    }
  }, [article.title, article.source]);

  const openInBrowser = useCallback(() => {
    Linking.openURL(article.url).catch(() => Alert.alert('Could not open the browser'));
  }, [article.url]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={styles.headerButton}
        >
          <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.brand}>BUSINESS BOOK</Text>
          <Text style={styles.source} numberOfLines={1}>
            {article.source}
          </Text>
          <View style={styles.hostRow}>
            <Ionicons name="lock-closed" size={11} color={colors.onNavyMuted} />
            <Text style={styles.host} numberOfLines={1}>
              {hostOf(article.url)}
            </Text>
          </View>
        </View>
        <Pressable
          onPress={openInBrowser}
          accessibilityRole="button"
          accessibilityLabel="Open in your browser"
          style={styles.headerButton}
        >
          <Ionicons name="open-outline" size={22} color="#FFFFFF" />
        </Pressable>
      </View>
      <View style={styles.track}>
        {loading ? <View style={[styles.progress, { width: `${Math.max(5, Math.round(progress * 100))}%` }]} /> : null}
      </View>

      <View style={styles.webWrap}>
        {failed ? (
          <View style={styles.failed}>
            <Text style={styles.failedTitle}>This page didn't load</Text>
            <Text style={styles.failedBody}>Check your connection, or open it in your browser.</Text>
            <View style={styles.failedActions}>
              <Pressable
                style={styles.failedButton}
                accessibilityRole="button"
                onPress={() => {
                  setFailed(false);
                  setLoading(true);
                  webRef.current?.reload();
                }}
              >
                <Text style={styles.failedButtonText}>Try again</Text>
              </Pressable>
              <Pressable style={[styles.failedButton, styles.failedButtonAlt]} accessibilityRole="button" onPress={openInBrowser}>
                <Text style={[styles.failedButtonText, { color: colors.navy }]}>Open in browser</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
        <WebView
          ref={webRef}
          source={{ uri: article.url }}
          style={failed ? styles.hidden : styles.web}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          onLoadProgress={({ nativeEvent }) => setProgress(nativeEvent.progress)}
          onError={() => setFailed(true)}
          onNavigationStateChange={(s) => setCanGoBack(s.canGoBack)}
          onShouldStartLoadWithRequest={(req) => {
            if (/^(https?|about|data|blob):/i.test(req.url)) return true;
            // mailto:, tel:, app links and similar go to the phone's own apps.
            Linking.openURL(req.url).catch(() => {});
            return false;
          }}
          setSupportMultipleWindows={false}
          allowsBackForwardNavigationGestures
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          allowsInlineMediaPlayback
          pullToRefreshEnabled
          decelerationRate="normal"
        />
      </View>

      <View style={[styles.barWrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <View style={styles.bar} accessibilityRole="toolbar">
          <View style={styles.barItem} accessible accessibilityLabel={`${stats.readerCount} readers`}>
            <Ionicons name="eye-outline" size={22} color="#FFFFFF" />
            <Text style={styles.barLabel}>{compactNumber(stats.readerCount)}</Text>
          </View>
          <Pressable
            style={styles.barItem}
            onPress={() => setCommentsOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Comments, ${stats.commentCount}`}
          >
            <Ionicons name="chatbubble-outline" size={22} color="#FFFFFF" />
            <Text style={styles.barLabel}>{compactNumber(stats.commentCount)}</Text>
          </Pressable>
          <Pressable style={styles.barItem} onPress={share} accessibilityRole="button" accessibilityLabel="Share article">
            <Ionicons name="share-outline" size={22} color="#FFFFFF" />
            <Text style={styles.barLabel}>Share</Text>
          </Pressable>
          <Pressable
            style={styles.barItem}
            onPress={toggleSave}
            accessibilityRole="button"
            accessibilityLabel={saved ? 'Remove from saved' : 'Save article'}
            accessibilityState={{ selected: saved }}
          >
            <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={22} color={saved ? colors.accent : '#FFFFFF'} />
            <Text style={styles.barLabel}>{saved ? 'Saved' : 'Save'}</Text>
          </Pressable>
        </View>
      </View>

      <CommentsSheet visible={commentsOpen} onClose={() => setCommentsOpen(false)} article={article} count={stats.commentCount} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy },
  header: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 8 },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  headerText: { flex: 1, minWidth: 0, gap: 1 },
  brand: { fontSize: 10, fontWeight: '800', letterSpacing: 1.4, color: colors.accent },
  source: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  hostRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  host: { fontSize: 12, color: colors.onNavyMuted, flexShrink: 1 },
  track: { height: 3, backgroundColor: colors.navy },
  progress: { height: 3, backgroundColor: colors.accent },
  webWrap: { flex: 1, backgroundColor: colors.surface },
  web: { flex: 1, backgroundColor: colors.surface },
  hidden: { flex: 0, height: 0, opacity: 0 },
  failed: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  failedTitle: { fontSize: 18, fontWeight: '800', color: colors.navy },
  failedBody: { fontSize: 15, color: colors.muted, textAlign: 'center' },
  failedActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  failedButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: colors.navy,
    justifyContent: 'center',
  },
  failedButtonAlt: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  failedButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  barWrap: { backgroundColor: colors.surface, paddingHorizontal: 12, paddingTop: 8 },
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.navy,
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  barItem: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 14 },
  barLabel: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
});
