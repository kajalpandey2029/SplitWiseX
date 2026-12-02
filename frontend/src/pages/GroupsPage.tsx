import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Plus, Users } from 'lucide-react';
import { groupsApi } from '@/api/endpoints';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency } from '@/utils/format';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';
import { CreateGroupModal } from '@/components/groups/CreateGroupModal';

export function GroupsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState('');

  const { data: groups = [], isLoading } = useQuery({
    queryKey: ['groups'],
    queryFn: groupsApi.list,
  });

  const joinMutation = useMutation({
    mutationFn: (code: string) => groupsApi.joinByCode(code),
    onSuccess: (g) => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      toast({ title: 'Joined group', description: `Welcome to "${g.name}"!`, variant: 'success' });
      setInviteCode('');
      setJoinOpen(false);
    },
    onError: (err: Error) => {
      toast({ title: 'Could not join group', description: err.message, variant: 'error' });
    },
  });

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    joinMutation.mutate(inviteCode.trim());
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Groups</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Shared spaces for trips, roommates, hostels, and events.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setJoinOpen(true)}>
            <KeyRound className="h-4 w-4" /> Join with Code
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Create Group
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No groups yet"
          description="Create a group to split bills with friends or join an existing group using an invite code."
          action={
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> Create Your First Group
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <Link key={g.id} to={`/groups/${g.id}`}>
              <Card className="p-5 transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card dark:hover:border-brand-600/60 h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant="brand">{g.category}</Badge>
                    <div className="flex -space-x-2">
                      {g.members.slice(0, 4).map((m) => (
                        <div
                          key={m.id}
                          title={m.name}
                          className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-brand-600 text-[10px] font-bold text-white dark:border-navy-card"
                        >
                          {m.name.charAt(0).toUpperCase()}
                        </div>
                      ))}
                      {g.member_count > 4 && (
                        <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-[10px] font-semibold text-slate-700 dark:border-navy-card dark:bg-navy-elevated dark:text-navy-softwhite">
                          +{g.member_count - 4}
                        </div>
                      )}
                    </div>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[#080D1B] dark:text-navy-softwhite">
                    {g.name}
                  </h3>
                  {g.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-navy-muted">
                      {g.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 dark:border-navy-border">
                  <div>
                    <p className="text-[11px] text-slate-400 dark:text-navy-muted">Total Spend</p>
                    <p className="text-sm font-semibold text-[#080D1B] dark:text-navy-softwhite">
                      {formatCurrency(g.total_expenses, user?.currency)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-400 dark:text-navy-muted">Your Balance</p>
                    <p
                      className={
                        g.your_balance >= 0
                          ? 'text-sm font-bold text-emerald-600 dark:text-emerald-400'
                          : 'text-sm font-bold text-rose-600 dark:text-rose-400'
                      }
                    >
                      {g.your_balance >= 0 ? '+' : ''}
                      {formatCurrency(g.your_balance, user?.currency)}
                    </p>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <CreateGroupModal open={createOpen} onClose={() => setCreateOpen(false)} />

      <Modal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        title="Join a Group"
        description="Enter the 8-character invite code shared by a group member."
      >
        <form onSubmit={handleJoin} className="space-y-4">
          <Input
            label="Invite Code"
            placeholder="e.g. A1B2C3D4"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setJoinOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={joinMutation.isPending}>
              Join Group
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
