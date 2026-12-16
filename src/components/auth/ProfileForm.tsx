'use client';

import { useActionState } from 'react';
import { updateProfile, type AuthActionState } from '@/app/auth/actions';
import type { Profile } from '@/types/database';

interface ProfileFormProps {
  profile: Profile | null;
  email: string | null;
}

const initialState: AuthActionState = {};

export function ProfileForm({ profile, email }: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState(updateProfile, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {state.error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {state.error}
        </div>
      ) : null}

      {state.success ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          {state.success}
        </div>
      ) : null}

      <div>
        <label htmlFor="profile-fullName" className="block text-sm font-medium text-muted">
          Full name
        </label>
        <input
          id="profile-fullName"
          name="fullName"
          type="text"
          required
          defaultValue={profile?.full_name ?? ''}
          className="mt-1.5 w-full rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-sm text-foreground focus:border-[#1452DF] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/20"
        />
      </div>

      <div>
        <span className="block text-sm font-medium text-muted">Email</span>
        <p className="mt-1 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-sm text-muted">
          {email ?? profile?.email ?? 'Not set'}
        </p>
      </div>

      <div>
        <label htmlFor="preferredLanguage" className="block text-sm font-medium text-muted">
          Language
        </label>
        <select
          id="preferredLanguage"
          name="preferredLanguage"
          defaultValue={profile?.preferred_language ?? 'en'}
          className="mt-1.5 w-full rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-sm text-foreground focus:border-[#1452DF] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/20"
        >
          <option value="en">English</option>
          <option value="bn">বাংলা (Bangla)</option>
        </select>
      </div>

      <div className="space-y-2.5 rounded-xl border border-border-subtle bg-surface p-4">
        <label className="flex items-center justify-between text-sm text-slate-800">
          <span>In-app queue reminders (2 people ahead)</span>
          <input
            type="checkbox"
            name="notificationsEnabled"
            defaultChecked={profile?.notifications_enabled ?? true}
            className="h-4 w-4 rounded border-slate-300 text-[#1452DF]"
          />
        </label>
        <label className="flex items-center justify-between text-sm text-slate-800">
          <span>Large-text queue view</span>
          <input
            type="checkbox"
            name="largeTextMode"
            defaultChecked={profile?.large_text_mode ?? false}
            className="h-4 w-4 rounded border-slate-300 text-[#1452DF]"
          />
        </label>
        <label className="flex items-center justify-between text-sm text-slate-800">
          <span>Low-data mode</span>
          <input
            type="checkbox"
            name="lowDataMode"
            defaultChecked={profile?.low_data_mode ?? false}
            className="h-4 w-4 rounded border-slate-300 text-[#1452DF]"
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-xl bg-[#1452DF] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0E3FB3] disabled:opacity-50"
      >
        {isPending ? 'Saving...' : 'Save preferences'}
      </button>
    </form>
  );
}
