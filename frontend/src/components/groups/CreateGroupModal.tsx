import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { groupsApi } from '@/api/endpoints';
import { useToast } from '@/contexts/ToastContext';
import { GROUP_CATEGORIES } from '@/components/ui/CategoryIcon';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export function CreateGroupModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>('Trip');
  const [description, setDescription] = useState('');

  const mutation = useMutation({
    mutationFn: () => groupsApi.create({ name: name.trim(), category, description: description.trim() || undefined }),
    onSuccess: (group) => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      toast({ title: 'Group created', description: `"${group.name}" is ready.`, variant: 'success' });
      setName('');
      setDescription('');
      onClose();
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to create group', description: err.message, variant: 'error' });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    mutation.mutate();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create a New Group"
      description="Organize shared expenses for trips, roommates, or events."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Group Name"
          placeholder="e.g. Goa Weekend Trip"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {GROUP_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <Input
          label="Description (optional)"
          placeholder="Shared flights, villas, and meals"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            Create Group
          </Button>
        </div>
      </form>
    </Modal>
  );
}
