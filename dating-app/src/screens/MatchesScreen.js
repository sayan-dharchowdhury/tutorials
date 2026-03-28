import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { fetchChatRooms, fetchChatPartner } from '../services/chatService';
import { useAuth } from '../context/AuthContext';
import { colors, fonts, radius, shadow } from '../utils/theme';

export default function MatchesScreen({ navigation }) {
  const { firebaseUser } = useAuth();
  const insets = useSafeAreaInsets();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const rawRooms = await fetchChatRooms(firebaseUser.uid);
      const enriched = await Promise.all(
        rawRooms.map(async (r) => {
          const partner = await fetchChatPartner(r.id, firebaseUser.uid);
          return { ...r, partner };
        })
      );
      setRooms(enriched.filter((r) => r.partner));
      setLoading(false);
    })();
  }, [firebaseUser]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Matches</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ flex: 1 }} />
      ) : rooms.length === 0 ? (
        <EmptyMatches />
      ) : (
        <FlatList
          data={rooms}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ padding: 16, gap: 2 }}
          renderItem={({ item }) => (
            <MatchRow
              room={item}
              onPress={() =>
                navigation.navigate('Chat', { chatRoomId: item.id, partner: item.partner })
              }
            />
          )}
        />
      )}
    </View>
  );
}

function MatchRow({ room, onPress }) {
  const { partner, lastMessage, lastMessageAt } = room;
  const timeLabel = lastMessageAt
    ? formatTime(lastMessageAt.toDate?.() ?? new Date(lastMessageAt))
    : '';

  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.8}>
      <Image
        source={{ uri: partner?.photos?.[0] ?? 'https://via.placeholder.com/60' }}
        style={styles.avatar}
      />
      <View style={styles.rowInfo}>
        <View style={styles.rowTop}>
          <Text style={styles.name}>{partner?.displayName?.split(' ')[0]}</Text>
          <Text style={styles.time}>{timeLabel}</Text>
        </View>
        <Text style={styles.lastMsg} numberOfLines={1}>
          {lastMessage ?? 'Say hi! 👋'}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

function EmptyMatches() {
  return (
    <View style={styles.empty}>
      <Ionicons name="heart-outline" size={64} color={colors.border} />
      <Text style={styles.emptyTitle}>No matches yet</Text>
      <Text style={styles.emptyText}>Keep swiping to find your spark!</Text>
    </View>
  );
}

function formatTime(date) {
  const now = new Date();
  const diff = now - date;
  if (diff < 60_000) return 'now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
  return date.toLocaleDateString();
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: '#fff',
  },
  title: { fontSize: fonts.size.lg, fontWeight: '700', color: colors.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 14,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.border,
  },
  rowInfo: { flex: 1 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  name: { fontSize: fonts.size.md, fontWeight: '700', color: colors.text },
  time: { fontSize: fonts.size.xs, color: colors.textLight },
  lastMsg: { fontSize: fonts.size.sm, color: colors.textLight },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyTitle: { fontSize: fonts.size.lg, fontWeight: '700', color: colors.text },
  emptyText: { fontSize: fonts.size.sm, color: colors.textLight },
});
