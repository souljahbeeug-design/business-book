import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { colors } from '../theme';
import { contact } from '../config';
import { PrimaryButton, TextButton } from '../components/ui';

/** Google Play's News policy needs contact details that are easy to find inside the app. */
export default function ContactScreen() {
  const call = () => Linking.openURL(`tel:${contact.phoneDial}`).catch(() => {});
  const openPage = () => WebBrowser.openBrowserAsync(contact.page).catch(() => {});

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.heading}>Phone</Text>
        <Text style={styles.phone} selectable>
          {contact.phoneDisplay}
        </Text>
        <Text style={styles.body}>
          Call us with questions about the app, your account, a comment you want reviewed, or a story or media house listed in
          Business Book.
        </Text>
        <PrimaryButton label="Call us" onPress={call} style={styles.button} />
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Who runs Business Book</Text>
        <Text style={styles.body}>Developer: {contact.developer}</Text>
        <Text style={styles.body}>Operated by {contact.operators}</Text>
        <Text style={styles.body}>{contact.address}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>About the news</Text>
        <Text style={styles.body}>
          Business Book brings together stories from media houses around the world. Every story shows the media house that
          published it and opens on that publisher's own website.
        </Text>
        <TextButton label="Open our contact page on the web" onPress={openPage} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ground },
  content: { padding: 16, gap: 16 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, gap: 6 },
  heading: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  phone: { fontSize: 24, fontWeight: '800', color: colors.navy },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
  button: { marginTop: 10 },
});
