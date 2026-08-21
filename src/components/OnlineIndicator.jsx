import React from 'react';
import { cn } from '@/lib/utils';

const ONLINE_WINDOW_MS = 3 * 60 * 1000; // 3 minutes

export function isOnline(lastSeen) {
  if (!lastSeen) return false;
  return Date.now() - new Date(lastSeen).getTime() < ONLINE_WINDOW_MS;
}

export default function OnlineIndicator({ lastSeen, className }) {
  const online = isOnline(lastSeen);
  return (
    <span
      className={cn('inline-block h-2 w-2 rounded-full shrink-0', online ? 'bg-green-500' : 'bg-muted-foreground/30', className)}
      title={online ? 'Online' : 'Offline'}
    />
  );
}