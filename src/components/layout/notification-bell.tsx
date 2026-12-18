"use client";

import { BellIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type BellNotification = { id: string; message: string; createdAt: string; read: boolean };

export function NotificationBell({
  unreadCount,
  notifications,
}: {
  unreadCount: number;
  notifications: BellNotification[];
}) {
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
        <PopoverHeader className="border-b p-3">
          <PopoverTitle>Notifications</PopoverTitle>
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
                <time dateTime={n.createdAt} className="text-xs text-muted-foreground">
                  {new Date(n.createdAt).toLocaleString()}
                </time>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
