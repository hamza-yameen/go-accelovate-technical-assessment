"use client";

import { BellIcon } from "lucide-react";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { markAllNotificationsRead, markNotificationRead } from "@/server/notifications/actions";

export type BellNotification = { id: string; message: string; createdAt: string; read: boolean };

export function NotificationBell({
  unreadCount,
  notifications,
}: {
  unreadCount: number;
  notifications: BellNotification[];
}) {
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<void>) => startTransition(action);

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="relative size-11"
            aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
          />
        }
      >
        <BellIcon />
        {unreadCount > 0 && (
          <span
            aria-hidden
            className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[0.625rem] leading-none font-semibold text-white"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-w-[calc(100vw-1rem)] gap-0 p-0">
        <PopoverHeader className="flex-row items-center justify-between border-b p-3">
          <PopoverTitle>Notifications</PopoverTitle>
          {unreadCount > 0 && (
            <Button
              variant="link"
              size="sm"
              className="h-auto p-0"
              disabled={pending}
              onClick={() => run(markAllNotificationsRead)}
            >
              Mark all as read
            </Button>
          )}
        </PopoverHeader>
        {notifications.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">You&apos;re all caught up.</p>
        ) : (
          <ul className="max-h-80 divide-y overflow-y-auto">
            {notifications.map((n) => (
              <li key={n.id} className="space-y-1 p-3 text-sm">
                <p className={cn(!n.read && "font-medium")}>
                  {!n.read && <span className="sr-only">Unread: </span>}
                  {n.message}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <time dateTime={n.createdAt} className="text-xs text-muted-foreground">
                    {new Date(n.createdAt).toLocaleString()}
                  </time>
                  {!n.read && (
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto p-0 text-xs"
                      disabled={pending}
                      onClick={() => run(() => markNotificationRead(n.id))}
                    >
                      Mark as read
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
