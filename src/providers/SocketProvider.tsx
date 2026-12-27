import { useQueryClient } from '@tanstack/react-query';
import React, { type ReactNode, useEffect } from 'react';
import { io, type Socket } from 'socket.io-client';
import { APP_CONFIG, QUERY_KEYS, SOCKET_EVENTS } from '@/constants';
import { useAuthStore } from '@/store';

interface SocketProviderProps {
  children: ReactNode;
}

export function SocketProvider({ children }: SocketProviderProps) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;

    const socket: Socket = io(APP_CONFIG.WS_URL, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
    });

    socket.on(SOCKET_EVENTS.NOTIFICATION_NEW, () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS.ALL });
    });

    socket.on(SOCKET_EVENTS.BOOKING_STATUS_UPDATED, (payload?: { bookingId?: string }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.ALL });
      if (payload?.bookingId) {
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.DETAIL(payload.bookingId) });
      }
    });

    socket.on(SOCKET_EVENTS.CHAT_MESSAGE_ALERT, (payload?: { bookingId?: string }) => {
      if (payload?.bookingId) {
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.MESSAGES(payload.bookingId) });
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [accessToken, isAuthenticated, queryClient]);

  return <>{children}</>;
}
