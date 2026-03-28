import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import SwipeCard, { CARD_W, CARD_H } from '../components/SwipeCard';
import SwipeMessageModal from '../components/SwipeMessageModal';
import MatchModal from '../components/MatchModal';
import { fetchCandidates, recordSwipeRight, recordSwipeLeft } from '../services/swipeService';
import { useAuth } from '../context/AuthContext';
import { colors, fonts, radius, shadow } from '../utils/theme';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

const { width: SCREEN_W } = Dimensions.get('window');
const MAX_VISIBLE_CARDS = 3;

export default function HomeScreen({ navigation }) {
  const { firebaseUser, userProfile } = useAuth();
  const insets = useSafeAreaInsets();

  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [matchData, setMatchData] = useState(null);
  const pendingSwipeRef = useRef(null); // profile awaiting swipe message decision

  // Load candidates
  const loadCards = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const candidates = await fetchCandidates(firebaseUser);
      setCards(candidates);
    } catch (e) {
      console.error('Failed to load candidates:', e);
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => { loadCards(); }, [loadCards]);

  // ---- Swipe handlers ----

  const handleSwipeLeft = useCallback((profile) => {
    setCards((prev) => prev.filter((c) => c.uid !== profile.uid));
    recordSwipeLeft(firebaseUser, profile.uid);
  }, [firebaseUser]);

  const handleSwipeRight = useCallback((profile) => {
    // Show message modal before completing swipe
    pendingSwipeRef.current = profile;
    setShowMessageModal(true);
  }, []);

  const handleSuperLike = useCallback(async (profile) => {
    setCards((prev) => prev.filter((c) => c.uid !== profile.uid));
    const result = await recordSwipeRight(firebaseUser, profile.uid, '⭐ Super Like!');
    if (result.matched) await triggerMatchModal(profile, result.chatRoomId);
  }, [firebaseUser]);

  // Called after user sends (or skips) the swipe message
  const finishSwipeRight = useCallback(async (message) => {
    const profile = pendingSwipeRef.current;
    if (!profile) return;
    setShowMessageModal(false);
    setCards((prev) => prev.filter((c) => c.uid !== profile.uid));
    const result = await recordSwipeRight(firebaseUser, profile.uid, message);
    if (result.matched) await triggerMatchModal(profile, result.chatRoomId);
    pendingSwipeRef.current = null;
  }, [firebaseUser]);

  const triggerMatchModal = async (matchedProfile, chatRoomId) => {
    setMatchData({ matchedProfile, chatRoomId });
    setShowMatchModal(true);
  };

  // Refetch when deck runs low
  useEffect(() => {
    if (!loading && cards.length <= 2) loadCards();
  }, [cards.length]);

  // ---- Action buttons (swipe programmatically) ----
  const topCard = cards[0];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
          <Ionicons name="person-circle-outline" size={30} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.logoRow}>
          <Ionicons name="flame" size={26} color={colors.primary} />
          <Text style={styles.logoText}>Spark</Text>
        </View>

        <TouchableOpacity onPress={() => navigation.navigate('Matches')}>
          <Ionicons name="chatbubble-ellipses-outline" size={28} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Card deck */}
      <View style={styles.deckArea}>
        {loading && cards.length === 0 ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : cards.length === 0 ? (
          <EmptyState onRefresh={loadCards} />
        ) : (
          <>
            {cards
              .slice(0, MAX_VISIBLE_CARDS)
              .reverse()
              .map((profile, i) => {
                const isTop = i === MAX_VISIBLE_CARDS - 1 - 0 &&
                  cards.indexOf(profile) === 0;
                return (
                  <View
                    key={profile.uid}
                    style={[
                      styles.cardWrapper,
                      {
                        transform: [
                          { scale: isTop ? 1 : 1 - (cards.indexOf(profile)) * 0.03 },
                          { translateY: isTop ? 0 : cards.indexOf(profile) * -10 },
                        ],
                        zIndex: isTop ? 10 : MAX_VISIBLE_CARDS - cards.indexOf(profile),
                      },
                    ]}
                  >
                    <SwipeCard
                      profile={profile}
                      isTop={isTop}
                      onSwipeLeft={handleSwipeLeft}
                      onSwipeRight={handleSwipeRight}
                      onSuperLike={handleSuperLike}
                    />
                  </View>
                );
              })}
          </>
        )}
      </View>

      {/* Action buttons */}
      {cards.length > 0 && (
        <View style={styles.actions}>
          {/* Rewind */}
          <ActionBtn
            icon="refresh"
            color="#FFA500"
            size={46}
            onPress={() => Alert.alert('Rewind', 'Upgrade to Spark+ to rewind!')}
          />
          {/* Nope */}
          <ActionBtn
            icon="close"
            color={colors.nope}
            size={62}
            onPress={() => topCard && handleSwipeLeft(topCard)}
          />
          {/* Super Like */}
          <ActionBtn
            icon="star"
            color={colors.superLike}
            size={46}
            onPress={() => topCard && handleSuperLike(topCard)}
          />
          {/* Like */}
          <ActionBtn
            icon="heart"
            color={colors.like}
            size={62}
            onPress={() => topCard && handleSwipeRight(topCard)}
          />
          {/* Boost */}
          <ActionBtn
            icon="flash"
            color={colors.primary}
            size={46}
            onPress={() => navigation.navigate('Premium')}
          />
        </View>
      )}

      {/* Swipe message modal */}
      <SwipeMessageModal
        visible={showMessageModal}
        profile={pendingSwipeRef.current}
        onSend={finishSwipeRight}
        onSkip={() => finishSwipeRight(null)}
      />

      {/* Match modal */}
      <MatchModal
        visible={showMatchModal}
        currentUser={userProfile}
        matchedUser={matchData?.matchedProfile}
        chatRoomId={matchData?.chatRoomId}
        onChat={() => {
          setShowMatchModal(false);
          navigation.navigate('Chat', { chatRoomId: matchData?.chatRoomId });
        }}
        onDismiss={() => setShowMatchModal(false)}
      />
    </View>
  );
}

function ActionBtn({ icon, color, size, onPress }) {
  return (
    <TouchableOpacity
      style={[styles.actionBtn, { width: size, height: size, borderRadius: size / 2, borderColor: color }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Ionicons name={icon} size={size * 0.42} color={color} />
    </TouchableOpacity>
  );
}

function EmptyState({ onRefresh }) {
  return (
    <View style={styles.emptyState}>
      <Ionicons name="search-outline" size={64} color={colors.border} />
      <Text style={styles.emptyTitle}>No more profiles</Text>
      <Text style={styles.emptyText}>Check back later or expand your distance</Text>
      <TouchableOpacity style={styles.refreshBtn} onPress={onRefresh}>
        <Text style={styles.refreshText}>Refresh</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logoText: { fontSize: fonts.size.xl, fontWeight: '800', color: colors.primary },
  deckArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardWrapper: {
    position: 'absolute',
    width: CARD_W,
    height: CARD_H,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingVertical: 20,
    paddingBottom: 32,
  },
  actionBtn: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    ...shadow.card,
  },
  emptyState: { alignItems: 'center', gap: 10 },
  emptyTitle: { fontSize: fonts.size.lg, fontWeight: '700', color: colors.text },
  emptyText: { fontSize: fonts.size.sm, color: colors.textLight, textAlign: 'center' },
  refreshBtn: {
    marginTop: 12,
    paddingHorizontal: 28,
    paddingVertical: 12,
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },
  refreshText: { color: '#fff', fontWeight: '700' },
});
