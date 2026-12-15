import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { connectSocket, disconnectSocket, getSocket } from '../lib/socket';
import { useAuth } from './AuthContext';
import { useQueryClient } from '@tanstack/react-query';

const NotificationContext = createContext({
  notifications: [],
  unreadCount: 0,
  markAllAsRead: () => {},
  markAsRead: (id) => {},
});

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const queryClient = useQueryClient();
  const debounceTimerRef = useRef(null);

  // Throttled refresh: at most one refetch burst per second, even under a constant event stream
  // (a resetting debounce would never fire while visitors are active).
  const scheduleRefresh = useCallback(() => {
    if (debounceTimerRef.current) return;
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      // Refetch every active tracker query; Google Analytics queries have their own polling.
      queryClient.invalidateQueries({
        predicate: (query) => !String(query.queryKey?.[0] || '').startsWith('ga-'),
      });
    }, 1000);
  }, [queryClient]);

  useEffect(() => {
    if (!isAuthenticated) {
      disconnectSocket();
      return undefined;
    }
    const socket = connectSocket();

    const handleNotification = (data) => {
      const notif = { ...data, id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, read: false };
      setNotifications(prev => [notif, ...prev].slice(0, 100));
      scheduleRefresh();
    };
    const liveEvents = ['event:tracked', 'visitor:identified', 'visitor:updated', 'recording:saved'];

    socket.on('notification', handleNotification);
    liveEvents.forEach(name => socket.on(name, scheduleRefresh));
    // After a dropped connection, catch up on everything that happened while offline.
    socket.on('connect', scheduleRefresh);

    return () => {
      socket.off('notification', handleNotification);
      liveEvents.forEach(name => socket.off(name, scheduleRefresh));
      socket.off('connect', scheduleRefresh);
      if (debounceTimerRef.current) { clearTimeout(debounceTimerRef.current); debounceTimerRef.current = null; }
      disconnectSocket();
    };
  }, [isAuthenticated, scheduleRefresh]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const markAsRead = (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, markAllAsRead, markAsRead }}>
      {children}
    </NotificationContext.Provider>
  );
};
