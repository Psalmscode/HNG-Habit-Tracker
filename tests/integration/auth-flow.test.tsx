import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

// Mock next/navigation
const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

// Mock the AuthContext
const mockLogin = vi.fn();
const mockLogout = vi.fn();
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ session: null, loading: false, login: mockLogin, logout: mockLogout }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import LoginForm from '@/components/auth/LoginForm';
import SignupForm from '@/components/auth/SignupForm';

const USERS_KEY = 'habit-tracker-users';
const SESSION_KEY = 'habit-tracker-session';

describe('auth flow', () => {
  beforeEach(() => {
    localStorage.clear();
    mockPush.mockClear();
    mockLogin.mockClear();
  });

  it('submits the signup form and creates a session', async () => {
    const user = userEvent.setup();
    render(<SignupForm />);

    await user.type(screen.getByTestId('auth-signup-email'), 'test@example.com');
    await user.type(screen.getByTestId('auth-signup-password'), 'password123');
    await user.click(screen.getByTestId('auth-signup-submit'));

    await waitFor(() => {
      // User should be saved to localStorage
      const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
      expect(users).toHaveLength(1);
      expect(users[0].email).toBe('test@example.com');
      // login should have been called
      expect(mockLogin).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'test@example.com' })
      );
      // Should redirect to dashboard
      expect(mockPush).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('shows an error for duplicate signup email', async () => {
    // Pre-seed a user
    localStorage.setItem(
      USERS_KEY,
      JSON.stringify([
        { id: 'u1', email: 'existing@example.com', password: 'pass', createdAt: new Date().toISOString() },
      ])
    );

    const user = userEvent.setup();
    render(<SignupForm />);

    await user.type(screen.getByTestId('auth-signup-email'), 'existing@example.com');
    await user.type(screen.getByTestId('auth-signup-password'), 'password123');
    await user.click(screen.getByTestId('auth-signup-submit'));

    await waitFor(() => {
      expect(screen.getByText('User already exists')).toBeInTheDocument();
    });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('submits the login form and stores the active session', async () => {
    // Pre-seed a user
    localStorage.setItem(
      USERS_KEY,
      JSON.stringify([
        { id: 'u1', email: 'user@example.com', password: 'secret', createdAt: new Date().toISOString() },
      ])
    );

    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByTestId('auth-login-email'), 'user@example.com');
    await user.type(screen.getByTestId('auth-login-password'), 'secret');
    await user.click(screen.getByTestId('auth-login-submit'));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'user@example.com', userId: 'u1' })
      );
      expect(mockPush).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('shows an error for invalid login credentials', async () => {
    localStorage.setItem(
      USERS_KEY,
      JSON.stringify([
        { id: 'u1', email: 'user@example.com', password: 'correct', createdAt: new Date().toISOString() },
      ])
    );

    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByTestId('auth-login-email'), 'user@example.com');
    await user.type(screen.getByTestId('auth-login-password'), 'wrongpassword');
    await user.click(screen.getByTestId('auth-login-submit'));

    await waitFor(() => {
      expect(screen.getByText('Invalid email or password')).toBeInTheDocument();
    });
    expect(mockPush).not.toHaveBeenCalled();
  });
});
