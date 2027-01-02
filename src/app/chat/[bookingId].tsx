import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { io, type Socket } from 'socket.io-client';
import {
  APP_CONFIG,
  FontSizes,
  FontWeights,
  Gradients,
  Palette,
  Radii,
  ROUTES,
  SOCKET_EVENTS,
  Spacing,
  FontFamilies,
} from '@/constants';
import { useBookingMessages, useSendBookingMessage } from '@/hooks';
import { useAuthStore } from '@/store';
import type { ChatMessage } from '@/types';
import { formatDateTime } from '@/utils';

export default function BookingChatScreen() {
  const params = useLocalSearchParams<{ bookingId?: string; bookingCode?: string }>();
  const bookingId = params.bookingId ?? '';
  const bookingCode = params.bookingCode ?? 'Booking Chat';

  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);

  const messagesQuery = useBookingMessages(bookingId);
  const sendRestMutation = useSendBookingMessage();

  const [liveMessages, setLiveMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [wsConnected, setWsConnected] = useState(false);
  const [otherTyping, setOtherTyping] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const listRef = useRef<FlatList<ChatMessage> | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync initial REST messages into local live list
  useEffect(() => {
    const fetched = messagesQuery.data?.data ?? [];
    setLiveMessages(fetched);
  }, [messagesQuery.data?.data]);

  // Connect dedicated Socket.IO listener for this booking chat room
  useEffect(() => {
    if (!bookingId || !accessToken) return;

    const socket = io(APP_CONFIG.WS_URL, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setWsConnected(true);
      socket.emit(SOCKET_EVENTS.JOIN_BOOKING, { bookingId });
      socket.emit(SOCKET_EVENTS.CHAT_READ, { bookingId });
    });

    socket.on('disconnect', () => {
      setWsConnected(false);
    });

    socket.on(SOCKET_EVENTS.CHAT_NEW_MESSAGE, (msg: ChatMessage) => {
      if (msg.bookingId !== bookingId) return;
      setLiveMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      if (msg.senderId !== user?.id) {
        socket.emit(SOCKET_EVENTS.CHAT_READ, { bookingId });
      }
    });

    socket.on(
      SOCKET_EVENTS.CHAT_TYPING,
      (payload: { bookingId?: string; userId?: string; name?: string; isTyping?: boolean }) => {
        if (payload.bookingId !== bookingId || payload.userId === user?.id) return;
        setOtherTyping(payload.isTyping ? payload.name ?? 'Participant' : null);
      }
    );

    socket.on(
      SOCKET_EVENTS.CHAT_READ_RECEIPT,
      (payload: { bookingId?: string; readBy?: string; readAt?: string }) => {
        if (payload.bookingId !== bookingId || payload.readBy === user?.id) return;
        setLiveMessages((prev) =>
          prev.map((m) =>
            m.senderId === user?.id && !m.readAt ? { ...m, readAt: payload.readAt } : m
          )
        );
      }
    );

    return () => {
      socket.emit(SOCKET_EVENTS.LEAVE_BOOKING, { bookingId });
      socket.disconnect();
      socketRef.current = null;
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, [bookingId, accessToken, user?.id]);

  const handleTextChange = (val: string) => {
    setText(val);
    if (!socketRef.current || !wsConnected) return;

    socketRef.current.emit(SOCKET_EVENTS.CHAT_TYPING, { bookingId, isTyping: true });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socketRef.current?.emit(SOCKET_EVENTS.CHAT_TYPING, { bookingId, isTyping: false });
    }, 1500);
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || !bookingId) return;
    setText('');

    if (socketRef.current?.connected) {
      socketRef.current.emit(SOCKET_EVENTS.CHAT_TYPING, { bookingId, isTyping: false });
      socketRef.current.emit(
        SOCKET_EVENTS.CHAT_SEND,
        { bookingId, body: trimmed },
        (ack?: { ok: boolean; message?: ChatMessage }) => {
          if (ack?.ok && ack.message) {
            setLiveMessages((prev) =>
              prev.some((m) => m.id === ack.message!.id) ? prev : [...prev, ack.message!]
            );
          }
        }
      );
      return;
    }

    // Fallback to REST API if socket is reconnecting
    sendRestMutation.mutate(
      { id: bookingId, body: trimmed },
      {
        onSuccess: (res) => {
          setLiveMessages((prev) =>
            prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data]
          );
        },
      }
    );
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isMine = item.senderId === user?.id;
    return (
      <View style={[styles.msgRow, isMine ? styles.msgRowMine : styles.msgRowOther]}>
        {isMine ? (
          <LinearGradient
            colors={Gradients.brand}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.bubble, styles.bubbleMine]}>
            <Text style={styles.msgTextOther}>{item.body}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.timeMine}>{formatDateTime(item.createdAt)}</Text>
              <Ionicons
                name={item.readAt ? 'checkmark-done' : 'checkmark'}
                size={13}
                color={item.readAt ? Palette.emerald400 : Palette.indigo100}
              />
            </View>
          </LinearGradient>
        ) : (
          <View style={[styles.bubble, styles.bubbleOther]}>
            {item.sender?.name ? <Text style={styles.senderName}>{item.sender.name}</Text> : null}
            <Text style={styles.msgTextOther}>{item.body}</Text>
            <Text style={styles.timeOther}>{formatDateTime(item.createdAt)}</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <LinearGradient colors={Gradients.hero} style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.BOOKINGS))}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
            <Ionicons name="arrow-back" size={20} color={Palette.ink} />
          </Pressable>
          <View style={styles.flex}>
            <View style={styles.titleRow}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {bookingCode}
              </Text>
              <View style={[styles.liveDot, wsConnected && styles.liveDotOn]} />
            </View>
            <Text style={styles.headerSub}>
              <Ionicons name="lock-closed" size={10} color={Palette.emerald400} /> Masked chat •
              Phone numbers hidden
            </Text>
          </View>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          {messagesQuery.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={Palette.indigo400} />
              <Text style={styles.mutedText}>Loading messages...</Text>
            </View>
          ) : (
            <FlatList
              ref={listRef}
              data={liveMessages}
              keyExtractor={(item) => item.id}
              renderItem={renderMessage}
              contentContainerStyle={styles.listContent}
              onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <Ionicons name="chatbubbles-outline" size={34} color={Palette.indigo400} />
                  <Text style={styles.emptyTitle}>Start the conversation</Text>
                  <Text style={styles.emptySub}>
                    Coordinate gate entry, tower directions, or arrival time safely here.
                  </Text>
                </View>
              }
            />
          )}

          {otherTyping ? (
            <View style={styles.typingBar}>
              <Text style={styles.typingText}>{otherTyping} is typing...</Text>
            </View>
          ) : null}

          {/* Input Bar */}
          <View style={styles.inputBar}>
            <TextInput
              placeholder="Write a message..."
              placeholderTextColor={Palette.inkMuted}
              value={text}
              onChangeText={handleTextChange}
              style={styles.input}
              multiline
              maxLength={1000}
            />
            <Pressable
              onPress={handleSend}
              disabled={!text.trim()}
              style={({ pressed }) => [
                styles.sendBtn,
                !text.trim() && styles.sendBtnDisabled,
                pressed && styles.pressed,
              ]}>
              <Ionicons name="send" size={18} color={Palette.white} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -6,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { color: Palette.ink, fontSize: FontSizes.lg, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  liveDot: { width: 8, height: 8, borderRadius: Radii.full, backgroundColor: Palette.borderStrong },
  liveDotOn: { backgroundColor: Palette.spruce700 },
  headerSub: { color: Palette.inkMuted, fontSize: 11, marginTop: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  mutedText: { color: Palette.inkMuted, fontSize: FontSizes.sm },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    gap: 10,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    gap: 8,
  },
  emptyTitle: { color: Palette.ink, fontSize: FontSizes.base, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  emptySub: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.xs,
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 18,
  },
  msgRow: { flexDirection: 'row', marginVertical: 2 },
  msgRowMine: { justifyContent: 'flex-end' },
  msgRowOther: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '80%',
    borderRadius: Radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 4,
  },
  bubbleMine: { borderBottomRightRadius: 4 },
  bubbleOther: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderBottomLeftRadius: 4,
  },
  senderName: { color: Palette.spruce900, fontSize: 11, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  msgText: { color: Palette.white, fontSize: FontSizes.sm, lineHeight: 20 },
  msgTextOther: { color: Palette.ink, fontSize: FontSizes.sm, lineHeight: 20 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  timeMine: { color: 'rgba(255, 255, 255, 0.78)', fontSize: 10 },
  timeOther: { color: Palette.inkMuted, fontSize: 10, alignSelf: 'flex-end' },
  typingBar: { paddingHorizontal: Spacing.base, paddingBottom: 6 },
  typingText: { color: Palette.spruce700, fontSize: FontSizes.xs, fontStyle: 'italic' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: Spacing.base,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    borderRadius: Radii.xl,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: Palette.ink,
    fontSize: FontSizes.sm,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.45 },
  pressed: { opacity: 0.8 },
});
