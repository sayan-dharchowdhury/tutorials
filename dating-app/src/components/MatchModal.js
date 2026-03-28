import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radius } from '../utils/theme';

export default function MatchModal({ visible, currentUser, matchedUser, chatRoomId, onChat, onDismiss }) {
  const scale = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, tension: 60, friction: 7, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start();
    } else {
      scale.setValue(0);
      opacity.setValue(0);
    }
  }, [visible]);

  if (!matchedUser) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onDismiss}>
      <LinearGradient
        colors={['rgba(255,75,110,0.95)', 'rgba(255,140,85,0.95)']}
        style={styles.overlay}
      >
        {/* Confetti-style background dots */}
        {DOTS.map((d, i) => (
          <View key={i} style={[styles.confettiDot, d]} />
        ))}

        <Animated.View style={[styles.content, { opacity, transform: [{ scale }] }]}>
          <Text style={styles.itsAMatch}>It's a Match! 🎉</Text>
          <Text style={styles.subtitle}>
            You and {matchedUser.displayName?.split(' ')[0]} liked each other
          </Text>

          {/* Avatar pair */}
          <View style={styles.avatarRow}>
            <View style={styles.avatarWrapper}>
              <Image
                source={{ uri: currentUser?.photos?.[0] ?? 'https://via.placeholder.com/120' }}
                style={styles.avatar}
              />
            </View>
            <View style={styles.heartCircle}>
              <Ionicons name="heart" size={28} color={colors.primary} />
            </View>
            <View style={styles.avatarWrapper}>
              <Image
                source={{ uri: matchedUser?.photos?.[0] ?? 'https://via.placeholder.com/120' }}
                style={styles.avatar}
              />
            </View>
          </View>

          {/* CTA */}
          <TouchableOpacity style={styles.chatBtn} onPress={onChat}>
            <Ionicons name="chatbubble-ellipses" size={20} color={colors.primary} />
            <Text style={styles.chatText}>Send a Message</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.dismissBtn} onPress={onDismiss}>
            <Text style={styles.dismissText}>Keep Swiping</Text>
          </TouchableOpacity>
        </Animated.View>
      </LinearGradient>
    </Modal>
  );
}

const DOTS = [
  { top: 80, left: 30, backgroundColor: '#FFD700', width: 12, height: 12, borderRadius: 6 },
  { top: 140, right: 40, backgroundColor: '#fff', width: 8, height: 8, borderRadius: 4 },
  { top: 220, left: 60, backgroundColor: '#FF8C55', width: 10, height: 10, borderRadius: 5 },
  { bottom: 200, right: 30, backgroundColor: '#FFD700', width: 14, height: 14, borderRadius: 7 },
  { bottom: 160, left: 20, backgroundColor: '#fff', width: 8, height: 8, borderRadius: 4 },
];

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confettiDot: { position: 'absolute' },
  content: { alignItems: 'center', padding: 32 },
  itsAMatch: {
    fontSize: 38,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: fonts.size.md,
    color: 'rgba(255,255,255,0.88)',
    marginTop: 8,
    marginBottom: 36,
    textAlign: 'center',
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 48,
  },
  avatarWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: '#fff',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  avatar: { width: '100%', height: '100%' },
  heartCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: -14,
    zIndex: 1,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 5,
  },
  chatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fff',
    paddingHorizontal: 36,
    paddingVertical: 16,
    borderRadius: radius.full,
    marginBottom: 14,
  },
  chatText: {
    fontSize: fonts.size.md,
    fontWeight: '700',
    color: colors.primary,
  },
  dismissBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  dismissText: {
    fontSize: fonts.size.md,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '600',
  },
});
