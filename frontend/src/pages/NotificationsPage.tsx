import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { notificationsApi } from '@/api/endpoints';
import { useAuth } from '@/contexts/AuthContext';
import { formatDate } from '@/utils/format';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';

export function NotificationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
  });

  const markRead = useMutation({
    mutationFn: (id: number) => notificationsApi.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllRead = useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Activity & Notifications</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time database-backed updates for expenses, groups, receipts, and settlements.
          </p>
        </div>
        {notifications.some((n) => !n.is_read) && (
          <Button
            size="sm"
            variant="outline"
            isLoading={markAllRead.isPending}
            onClick={() => markAllRead.mutate()}
          >
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="All caught up"
          description="Notifications appear here when expenses, group invites, or settlements occur."
        />
      ) : (
        <Card className="divide-y divide-slate-100 dark:divide-slate-800">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-center justify-between gap-4 p-4 ${
                n.is_read ? '' : 'bg-brand-50/40 dark:bg-brand-950/20'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</p>
                  {!n.is_read && <Badge variant="brand">New</Badge>}
                </div>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{n.message}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {formatDate(n.created_at, user?.date_format)}
                </p>
              </div>
              {!n.is_read && (
                <Button size="sm" variant="ghost" onClick={() => markRead.mutate(n.id)}>
                  Mark read
                </Button>
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
