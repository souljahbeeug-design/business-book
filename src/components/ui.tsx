import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radius } from '../theme';

export function PrimaryButton(props: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const inactive = props.disabled || props.busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!props.busy }}
      onPress={inactive ? undefined : props.onPress}
      style={({ pressed }) => [styles.primary, inactive && styles.inactive, pressed && styles.pressed, props.style]}
    >
      {props.busy ? <ActivityIndicator color={colors.navy} /> : <Text style={styles.primaryLabel}>{props.label}</Text>}
    </Pressable>
  );
}

export function TextButton(props: { label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable accessibilityRole="button" onPress={props.onPress} hitSlop={8} style={styles.textButton}>
      <Text style={[styles.textButtonLabel, props.color ? { color: props.color } : null]}>{props.label}</Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string; error?: string | null }) {
  const { label, error, style, ...rest } = props;
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#8A919E"
        style={[styles.input, error ? styles.inputError : null, style]}
        {...rest}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function EmptyState(props: { title: string; body?: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{props.title}</Text>
      {props.body ? <Text style={styles.emptyBody}>{props.body}</Text> : null}
      {props.action ? (
        <PrimaryButton
          label={props.action.label}
          onPress={props.action.onPress}
          style={{ marginTop: 16, alignSelf: 'stretch' }}
        />
      ) : null}
    </View>
  );
}

export function Loading() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.navy} size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  primary: {
    minHeight: 52,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryLabel: { color: colors.navy, fontSize: 16, fontWeight: '800' },
  inactive: { opacity: 0.55 },
  pressed: { opacity: 0.85 },
  textButton: { minHeight: 44, justifyContent: 'center' },
  textButtonLabel: { color: colors.navy, fontSize: 15, fontWeight: '700' },
  field: { gap: 6 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: colors.muted },
  input: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#C9CFD8',
    backgroundColor: colors.inputBg,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.text,
  },
  inputError: { borderColor: colors.danger },
  error: { color: colors.danger, fontSize: 13 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: colors.navy, textAlign: 'center' },
  emptyBody: { fontSize: 15, lineHeight: 22, color: colors.muted, textAlign: 'center' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
