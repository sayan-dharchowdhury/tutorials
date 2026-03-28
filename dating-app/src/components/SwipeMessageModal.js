import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Image,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radius, shadow } from '../utils/theme';

/**
 * Modal shown when user presses the "💌 Send Message" button while swiping right.
 * Lets them drop 1 message that will appear in the chat if it's a mutual match.
 */
export default function SwipeMessageModal({ visible, profile, onSend, onSkip }) {
  const [message, setMessage] = useState('');
  const inputRef = useRef(null);

  const handleSend = () => {
    onSend(message.trim());
    setMessage('');
  };

  const handleSkip = () => {
    onSkip();
    setMessage('');
  };

  const canSend = message.trim().length > 0;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleSkip}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={handleSkip} />

        <View style={styles.sheet}>
          {/* Profile mini card */}
          <View style={styles.profileRow}>
            <Image
              source={{ uri: profile?.photos?.[0] ?? 'https://via.placeholder.com/80' }}
              style={styles.avatar}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.profileName}>
                {profile?.displayName?.split(' ')[0] ?? 'them'}
              </Text>
              <Text style={styles.profileSub}>
                Drop a message — they'll see it if you match 💬
              </Text>
            </View>
          </View>

          {/* Message input */}
          <View style={styles.inputRow}>
            <TextInput
              ref={inputRef}
              style={styles.input}
              placeholder="Say something charming…"
              placeholderTextColor={colors.textLight}
              value={message}
              onChangeText={setMessage}
              maxLength={200}
              multiline
              autoFocus
              returnKeyType="send"
              onSubmitEditing={canSend ? handleSend : undefined}
            />
            <Text style={styles.charCount}>{200 - message.length}</Text>
          </View>

          {/* Preset openers */}
          <View style={styles.presets}>
            {PRESETS.map((p) => (
              <TouchableOpacity
                key={p}
                style={styles.preset}
                onPress={() => setMessage(p)}
              >
                <Text style={styles.presetText}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.skipBtn} onPress={handleSkip}>
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sendBtn, !canSend && styles.sendBtnDisabled]}
              onPress={handleSend}
              disabled={!canSend}
            >
              <Ionicons name="send" size={18} color="#fff" />
              <Text style={styles.sendText}>Send & Like</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const PRESETS = [
  "Hey, you seem fun! 👋",
  "Your smile caught my eye ✨",
  "Coffee or adventure? ☕🏔️",
];

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 44 : 24,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 20,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.border,
  },
  profileName: {
    fontSize: fonts.size.lg,
    fontWeight: '700',
    color: colors.text,
  },
  profileSub: {
    fontSize: fonts.size.xs,
    color: colors.textLight,
    marginTop: 2,
  },
  inputRow: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.primary,
    padding: 12,
    minHeight: 80,
    marginBottom: 12,
  },
  input: {
    fontSize: fonts.size.md,
    color: colors.text,
    flex: 1,
  },
  charCount: {
    fontSize: fonts.size.xs,
    color: colors.textLight,
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  preset: {
    backgroundColor: colors.background,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  presetText: {
    fontSize: fonts.size.xs,
    color: colors.text,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  skipBtn: {
    flex: 1,
    height: 50,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: fonts.size.md,
    fontWeight: '600',
    color: colors.textLight,
  },
  sendBtn: {
    flex: 2,
    height: 50,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...shadow.btn,
  },
  sendBtnDisabled: { opacity: 0.5 },
  sendText: {
    fontSize: fonts.size.md,
    fontWeight: '700',
    color: '#fff',
  },
});
