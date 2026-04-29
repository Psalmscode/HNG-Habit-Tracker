'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { getHabitsForUser, getHabits, saveHabits } from '@/lib/storage';
import { Habit } from '@/types/habit';
import HabitCard from '@/components/habits/HabitCard';
import HabitForm from '@/components/habits/HabitForm';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

type FormMode = 'none' | 'create' | 'edit';

export default function Dashboard() {
  const router = useRouter();
  const { session, loading, logout } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [formMode, setFormMode] = useState<FormMode>('none');
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const today = getToday();

  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.push('/login');
      return;
    }
    const userHabits = getHabitsForUser(session.userId);
    setHabits(userHabits);
  }, [session, loading, router]);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const handleCreateSave = (name: string, description: string) => {
    if (!session) return;
    const newHabit: Habit = {
      id: generateId(),
      userId: session.userId,
      name,
      description,
      frequency: 'daily',
      createdAt: new Date().toISOString(),
      completions: [],
    };
    const allHabits = getHabits();
    saveHabits([...allHabits, newHabit]);
    setHabits((prev) => [...prev, newHabit]);
    setFormMode('none');
  };

  const handleEditSave = (name: string, description: string) => {
    if (!editingHabit || !session) return;
    const updated: Habit = {
      ...editingHabit,
      name,
      description,
    };
    const allHabits = getHabits();
    const newAll = allHabits.map((h) => (h.id === updated.id ? updated : h));
    saveHabits(newAll);
    setHabits((prev) => prev.map((h) => (h.id === updated.id ? updated : h)));
    setEditingHabit(null);
    setFormMode('none');
  };

  const handleUpdate = (updated: Habit) => {
    const allHabits = getHabits();
    const newAll = allHabits.map((h) => (h.id === updated.id ? updated : h));
    saveHabits(newAll);
    setHabits((prev) => prev.map((h) => (h.id === updated.id ? updated : h)));
  };

  const handleEdit = (habit: Habit) => {
    setEditingHabit(habit);
    setFormMode('edit');
  };

  const handleDelete = (habitId: string) => {
    const allHabits = getHabits();
    const newAll = allHabits.filter((h) => h.id !== habitId);
    saveHabits(newAll);
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
  };

  const handleCancel = () => {
    setFormMode('none');
    setEditingHabit(null);
  };

  if (loading) return null;
  if (!session) return null;

  return (
    <div data-testid="dashboard-page" className="min-h-screen bg-stone-950">
      <header className="border-b border-stone-800 px-4 py-4">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-amber-500 flex items-center justify-center shadow shadow-amber-500/30">
              <svg width="14" height="14" viewBox="0 0 32 32" fill="none">
                <path d="M8 16l5 5 11-11" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="text-white font-bold text-sm">Habit Tracker</span>
          </div>
          <button
            data-testid="auth-logout-button"
            onClick={handleLogout}
            className="text-stone-400 hover:text-white text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-amber-500 rounded px-2 py-1"
          >
            Log out
          </button>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-white font-bold text-lg">My Habits</h1>
            <p className="text-stone-400 text-xs mt-0.5">{today}</p>
          </div>
          {formMode === 'none' && (
            <button
              data-testid="create-habit-button"
              onClick={() => setFormMode('create')}
              className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold rounded-xl px-4 py-2 text-sm transition focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              + New habit
            </button>
          )}
        </div>

        {formMode === 'create' && (
          <div className="mb-5">
            <HabitForm onSave={handleCreateSave} onCancel={handleCancel} />
          </div>
        )}

        {formMode === 'edit' && editingHabit && (
          <div className="mb-5">
            <HabitForm
              initialHabit={editingHabit}
              onSave={handleEditSave}
              onCancel={handleCancel}
            />
          </div>
        )}

        {habits.length === 0 && formMode === 'none' && (
          <div
            data-testid="empty-state"
            className="text-center py-16"
          >
            <div className="text-4xl mb-4">🌱</div>
            <h2 className="text-white font-semibold mb-2">No habits yet</h2>
            <p className="text-stone-400 text-sm mb-6">
              Start by creating your first habit to begin building your streak.
            </p>
            <button
              onClick={() => setFormMode('create')}
              className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold rounded-xl px-5 py-2.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              Create your first habit
            </button>
          </div>
        )}

        {habits.length > 0 && (
          <div className="space-y-3">
            {habits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                today={today}
                onUpdate={handleUpdate}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
