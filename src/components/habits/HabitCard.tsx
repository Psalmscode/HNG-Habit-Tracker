'use client';

import { useState } from 'react';
import { Habit } from '@/types/habit';
import { getHabitSlug } from '@/lib/slug';
import { calculateCurrentStreak } from '@/lib/streaks';
import { toggleHabitCompletion } from '@/lib/habits';

interface HabitCardProps {
  habit: Habit;
  today: string;
  onUpdate: (habit: Habit) => void;
  onEdit: (habit: Habit) => void;
  onDelete: (habitId: string) => void;
}

export default function HabitCard({ habit, today, onUpdate, onEdit, onDelete }: HabitCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const slug = getHabitSlug(habit.name);
  const streak = calculateCurrentStreak(habit.completions, today);
  const isCompleted = habit.completions.includes(today);

  const handleToggle = () => {
    const updated = toggleHabitCompletion(habit, today);
    onUpdate(updated);
  };

  const handleDeleteClick = () => {
    setConfirmDelete(true);
  };

  const handleConfirmDelete = () => {
    onDelete(habit.id);
  };

  const handleCancelDelete = () => {
    setConfirmDelete(false);
  };

  return (
    <div
      data-testid={`habit-card-${slug}`}
      className={`rounded-2xl border p-4 transition-all ${
        isCompleted
          ? 'bg-amber-950/30 border-amber-800/50'
          : 'bg-stone-900 border-stone-700'
      }`}
    >
      {confirmDelete ? (
        <div className="text-center py-2">
          <p className="text-stone-300 text-sm mb-4">
            Delete <span className="font-semibold text-white">{habit.name}</span>? This cannot be undone.
          </p>
          <div className="flex gap-3">
            <button
              onClick={handleCancelDelete}
              className="flex-1 bg-stone-800 hover:bg-stone-700 text-stone-300 font-medium rounded-xl px-4 py-2 text-sm transition focus:outline-none focus:ring-2 focus:ring-stone-500"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmDelete}
              data-testid="confirm-delete-button"
              className="flex-1 bg-red-700 hover:bg-red-600 text-white font-semibold rounded-xl px-4 py-2 text-sm transition focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Delete
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="min-w-0 flex-1">
              <h3 className={`font-semibold text-sm truncate ${isCompleted ? 'text-amber-200' : 'text-white'}`}>
                {habit.name}
              </h3>
              {habit.description && (
                <p className="text-stone-400 text-xs mt-0.5 truncate">{habit.description}</p>
              )}
            </div>
            <div
              data-testid={`habit-streak-${slug}`}
              className="flex items-center gap-1 shrink-0"
            >
              <span className="text-amber-400 text-xs">🔥</span>
              <span className={`text-sm font-bold ${streak > 0 ? 'text-amber-400' : 'text-stone-500'}`}>
                {streak}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              data-testid={`habit-complete-${slug}`}
              onClick={handleToggle}
              className={`flex-1 flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                isCompleted
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-stone-800 hover:bg-stone-700 text-stone-300'
              }`}
            >
              {isCompleted ? (
                <>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Done today
                </>
              ) : (
                'Mark complete'
              )}
            </button>

            <button
              data-testid={`habit-edit-${slug}`}
              onClick={() => onEdit(habit)}
              className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-stone-200 transition focus:outline-none focus:ring-2 focus:ring-stone-500"
              aria-label={`Edit ${habit.name}`}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M9.5 2.5l2 2L4 12H2v-2L9.5 2.5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
              </svg>
            </button>

            <button
              data-testid={`habit-delete-${slug}`}
              onClick={handleDeleteClick}
              className="p-2 rounded-xl bg-stone-800 hover:bg-red-950 text-stone-400 hover:text-red-400 transition focus:outline-none focus:ring-2 focus:ring-red-500"
              aria-label={`Delete ${habit.name}`}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M2 4h10M5 4V2.5h4V4M5.5 6.5v4M8.5 6.5v4M3 4l.7 7.5h6.6L11 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
