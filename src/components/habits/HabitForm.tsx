'use client';

import { useState, useEffect } from 'react';
import { Habit } from '@/types/habit';
import { validateHabitName } from '@/lib/validators';

interface HabitFormProps {
  initialHabit?: Habit;
  onSave: (name: string, description: string) => void;
  onCancel: () => void;
}

export default function HabitForm({ initialHabit, onSave, onCancel }: HabitFormProps) {
  const [name, setName] = useState(initialHabit?.name ?? '');
  const [description, setDescription] = useState(initialHabit?.description ?? '');
  const [nameError, setNameError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateHabitName(name);
    if (!result.valid) {
      setNameError(result.error!);
      return;
    }
    setNameError('');
    onSave(result.value, description.trim());
  };

  return (
    <div className="bg-stone-900 border border-stone-700 rounded-2xl p-5" data-testid="habit-form">
      <h2 className="text-white font-semibold text-base mb-4">
        {initialHabit ? 'Edit habit' : 'New habit'}
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="habit-name" className="block text-sm font-medium text-stone-300 mb-1.5">
            Name <span className="text-amber-500">*</span>
          </label>
          <input
            id="habit-name"
            type="text"
            data-testid="habit-name-input"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError('');
            }}
            className="w-full bg-stone-800 border border-stone-600 text-white rounded-xl px-4 py-2.5 text-sm placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition"
            placeholder="e.g. Drink Water"
          />
          {nameError && (
            <p className="text-red-400 text-xs mt-1" role="alert">
              {nameError}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="habit-description" className="block text-sm font-medium text-stone-300 mb-1.5">
            Description <span className="text-stone-500">(optional)</span>
          </label>
          <input
            id="habit-description"
            type="text"
            data-testid="habit-description-input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-stone-800 border border-stone-600 text-white rounded-xl px-4 py-2.5 text-sm placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition"
            placeholder="Short note about this habit"
          />
        </div>

        <div>
          <label htmlFor="habit-frequency" className="block text-sm font-medium text-stone-300 mb-1.5">
            Frequency
          </label>
          <select
            id="habit-frequency"
            data-testid="habit-frequency-select"
            defaultValue="daily"
            className="w-full bg-stone-800 border border-stone-600 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition"
          >
            <option value="daily">Daily</option>
          </select>
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-stone-800 hover:bg-stone-700 text-stone-300 font-medium rounded-xl px-4 py-2.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-stone-500"
          >
            Cancel
          </button>
          <button
            type="submit"
            data-testid="habit-save-button"
            className="flex-1 bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold rounded-xl px-4 py-2.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
