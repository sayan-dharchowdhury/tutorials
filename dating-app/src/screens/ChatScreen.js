import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Image,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { subscribeToMessages, sendMessage, fetchChatPartner } from '../services/chatService';
import { useAuth } from '../context/AuthContext';
import { colors, fonts, radius } from '../utils/theme';

export default function ChatScreen({ route, navigation }) {
  const { chatRoomId, partner: routePartner } = route.params;
  const { firebaseUser } = useAuth();
  const insets = useSafeAreaInsets();

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [partner, setPartner] = useState(routePartner ?? null);
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);

  // Load partner if not passed via route
  useEffect(() => {
    if (!partner) {
      fetchChatPartner(chatRoomId, firebaseUser.uid).then(setPartner);
    }
  }, [chatRoomId]);

  // Subscribe to real-time messages
  useEffect(() => {
    const unsub = subscribeToMessages(chatRoomId, (msgs) => {
      setMessages(msgs.reverse()); // FlatList with inverted={true}
    });
    return unsub;
  }, [chatRoomId]);

  const handleSend = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setText('');
    setSending(true);
    try {
      await sendMessage(chatRoomId, firebaseUser.uid, trimmed);
    } finally {
      setSending(false);
    }
  }, [text, sending, chatRoomId, firebaseUser]);

  const renderMessage = ({ item }) => {
    const isMe = item.user?._id === firebaseUser.uid;
    return (
      <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
        {item.isSwipeMessage && !isMe && (
          <View style={styles.swipeBadge}>
            <Ionicons name="heart" size={10} color={colors.primary} />
            <Text style={styles.swipeBadgeText}>Swipe message</Text>
          </View>
        )}
        <Text style={[styles.bubbleText, isMe && styles.bubbleTextMe]}>{item.text}</Text>
        <Text style={[styles.timestamp, isMe && styles.timestampMe]}>
          {formatTime(item.createdAt)}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        {partner ? (
          <TouchableOpacity style={styles.partnerInfo} activeOpacity={0.85}>
            <Image
              source={{ uri: partner.photos?.[0] ?? 'https://via.placeholder.com/40' }}
              style={styles.partnerAvatar}
            />
            <View>
              <Text style={styles.partnerName}>{partner.displayName?.split(' ')[0]}</Text>
              <Text style={styles.partnerStatus}>Active now</Text>
            </View>
          </TouchableOpacity>
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
        <TouchableOpacity>
          <Ionicons name="ellipsis-horizontal" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m._id?.toString() ?? Math.random().toString()}
        renderItem={renderMessage}
        inverted
        contentContainerStyle={styles.messageList}
        showsVerticalScrollIndicator={false}
      />

      {/* Input bar */}
      <View style={[styles.inputBar, { paddingBottom: insets.bottom + 8 }]}>
        <TextInput
          style={styles.input}
          placeholder="Type a message…"
          placeholderTextColor={colors.textLight}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={1000}
          returnKeyType="send"
          onSubmitEditing={handleSend}
          blurOnSubmit={false}
        />
        <TouchableOpacity
          style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!text.trim() || sending}
        >
          <Ionicons name="send" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

function formatTime(date) {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { padding: 4 },
  partnerInfo: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, marginLeft: 8 },
  partnerAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.border },
  partnerName: { fontSize: fonts.size.md, fontWeight: '700', color: colors.text },
  partnerStatus: { fontSize: fonts.size.xs, color: colors.like },
  messageList: { padding: 16, gap: 8 },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.lg,
    marginBottom: 4,
  },
  bubbleMe: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleThem: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  bubbleText: { fontSize: fonts.size.md, color: colors.text, lineHeight: 20 },
  bubbleTextMe: { color: '#fff' },
  timestamp: { fontSize: 10, color: colors.textLight, marginTop: 4, alignSelf: 'flex-end' },
  timestampMe: { color: 'rgba(255,255,255,0.7)' },
  swipeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginBottom: 4,
  },
  swipeBadgeText: { fontSize: 10, color: colors.primary, fontWeight: '600' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    backgroundColor: colors.background,
    borderRadius: radius.full,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: fonts.size.md,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
});
