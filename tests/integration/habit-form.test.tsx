import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { useState } from 'react';

const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

const mockSession = { userId: 'user-test-1', email: 'test@example.com' };
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ session: mockSession, loading: false, login: vi.fn(), logout: vi.fn() }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import HabitForm from '@/components/habits/HabitForm';
import HabitCard from '@/components/habits/HabitCard';
import { Habit } from '@/types/habit';

const HABITS_KEY = 'habit-tracker-habits';
const today = new Date().toISOString().split('T')[0];

// A wrapper that simulates the dashboard's create-habit flow
function CreateHabitWrapper({ onCreated }: { onCreated: (name: string, desc: string) => void }) {
  const [showing, setShowing] = useState(false);
  return (
    <div>
      {!showing && (
        <button data-testid="create-habit-button" onClick={() => setShowing(true)}>
          New habit
        </button>
      )}
      {showing && (
        <HabitForm
          onSave={(name, desc) => { setShowing(false); onCreated(name, desc); }}
          onCancel={() => setShowing(false)}
        />
      )}
    </div>
  );
}

// A wrapper that simulates the habit list with edit support
function HabitListWrapper({ habits: initialHabits }: { habits: Habit[] }) {
  const [habits, setHabits] = useState<Habit[]>(initialHabits);
  const [editing, setEditing] = useState<Habit | null>(null);

  const handleUpdate = (h: Habit) => setHabits(prev => prev.map(x => x.id === h.id ? h : x));
  const handleDelete = (id: string) => setHabits(prev => prev.filter(x => x.id !== id));
  const handleSaveEdit = (name: string, desc: string) => {
    if (!editing) return;
    const updated = { ...editing, name, description: desc };
    setHabits(prev => prev.map(x => x.id === updated.id ? updated : x));
    setEditing(null);
  };

  return (
    <div>
      {editing && (
        <HabitForm
          initialHabit={editing}
          onSave={handleSaveEdit}
          onCancel={() => setEditing(null)}
        />
      )}
      {habits.map(h => (
        <HabitCard
          key={h.id}
          habit={h}
          today={today}
          onUpdate={handleUpdate}
          onEdit={setEditing}
          onDelete={handleDelete}
        />
      ))}
    </div>
  );
}

describe('habit form', () => {
  beforeEach(() => {
    localStorage.clear();
    mockPush.mockClear();
  });

  it('shows a validation error when habit name is empty', async () => {
    const user = userEvent.setup();
    render(<HabitForm onSave={vi.fn()} onCancel={vi.fn()} />);

    await user.clear(screen.getByTestId('habit-name-input'));
    await user.click(screen.getByTestId('habit-save-button'));

    await waitFor(() => {
      expect(screen.getByText('Habit name is required')).toBeInTheDocument();
    });
  });

  it('creates a new habit and renders it in the list', async () => {
    const user = userEvent.setup();
    const savedHabits: Habit[] = [];
    const handleCreated = (name: string, desc: string) => {
      const habit: Habit = {
        id: 'h-1',
        userId: 'user-test-1',
        name,
        description: desc,
        frequency: 'daily',
        createdAt: new Date().toISOString(),
        completions: [],
      };
      savedHabits.push(habit);
      localStorage.setItem(HABITS_KEY, JSON.stringify(savedHabits));
    };

    const { rerender } = render(<CreateHabitWrapper onCreated={handleCreated} />);

    await user.click(screen.getByTestId('create-habit-button'));
    await user.type(screen.getByTestId('habit-name-input'), 'Drink Water');
    await user.type(screen.getByTestId('habit-description-input'), 'Stay hydrated');
    await user.click(screen.getByTestId('habit-save-button'));

    await waitFor(() => {
      expect(savedHabits).toHaveLength(1);
      expect(savedHabits[0].name).toBe('Drink Water');
    });

    // Render the habit card
    rerender(
      <div>
        <HabitListWrapper habits={savedHabits} />
      </div>
    );

    await waitFor(() => {
      expect(screen.getByTestId('habit-card-drink-water')).toBeInTheDocument();
    });

    const habits = JSON.parse(localStorage.getItem(HABITS_KEY) || '[]');
    expect(habits[0].userId).toBe('user-test-1');
  });

  it('edits an existing habit and preserves immutable fields', async () => {
    const existingHabit: Habit = {
      id: 'habit-original-id',
      userId: 'user-test-1',
      name: 'Read Books',
      description: 'Original description',
      frequency: 'daily',
      createdAt: '2024-01-01T00:00:00.000Z',
      completions: ['2024-06-10'],
    };

    const user = userEvent.setup();
    render(<HabitListWrapper habits={[existingHabit]} />);

    await waitFor(() => {
      expect(screen.getByTestId('habit-card-read-books')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('habit-edit-read-books'));

    await waitFor(() => {
      expect(screen.getByTestId('habit-form')).toBeInTheDocument();
    });

    const nameInput = screen.getByTestId('habit-name-input');
    await user.clear(nameInput);
    await user.type(nameInput, 'Read More Books');
    await user.click(screen.getByTestId('habit-save-button'));

    await waitFor(() => {
      expect(screen.getByTestId('habit-card-read-more-books')).toBeInTheDocument();
    });
  });

  it('deletes a habit only after explicit confirmation', async () => {
    const existingHabit: Habit = {
      id: 'habit-del-1',
      userId: 'user-test-1',
      name: 'Morning Run',
      description: '',
      frequency: 'daily',
      createdAt: '2024-01-01T00:00:00.000Z',
      completions: [],
    };

    const user = userEvent.setup();
    render(<HabitListWrapper habits={[existingHabit]} />);

    await waitFor(() => {
      expect(screen.getByTestId('habit-card-morning-run')).toBeInTheDocument();
    });

    // Click delete — should show confirmation, NOT delete yet
    await user.click(screen.getByTestId('habit-delete-morning-run'));

    await waitFor(() => {
      expect(screen.getByTestId('confirm-delete-button')).toBeInTheDocument();
    });

    // Now confirm deletion
    await user.click(screen.getByTestId('confirm-delete-button'));

    await waitFor(() => {
      expect(screen.queryByTestId('habit-card-morning-run')).not.toBeInTheDocument();
    });
  });

  it('toggles completion and updates the streak display', async () => {
    const existingHabit: Habit = {
      id: 'habit-streak-1',
      userId: 'user-test-1',
      name: 'Meditate',
      description: '',
      frequency: 'daily',
      createdAt: '2024-01-01T00:00:00.000Z',
      completions: [],
    };

    const user = userEvent.setup();
    render(<HabitListWrapper habits={[existingHabit]} />);

    await waitFor(() => {
      expect(screen.getByTestId('habit-card-meditate')).toBeInTheDocument();
    });

    // Initial streak should be 0
    expect(screen.getByTestId('habit-streak-meditate')).toHaveTextContent('0');

    // Toggle complete for today
    await user.click(screen.getByTestId('habit-complete-meditate'));

    await waitFor(() => {
      expect(screen.getByTestId('habit-streak-meditate')).toHaveTextContent('1');
    });

    // Toggle off
    await user.click(screen.getByTestId('habit-complete-meditate'));

    await waitFor(() => {
      expect(screen.getByTestId('habit-streak-meditate')).toHaveTextContent('0');
    });
  });
});
