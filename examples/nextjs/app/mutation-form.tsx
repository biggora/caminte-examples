'use client';

import { useActionState } from 'react';
import type { ReactNode } from 'react';
import { mutate } from './actions';

export function MutationForm({
  children,
  label,
  className = '',
  confirmation,
}: {
  children: ReactNode;
  label: string;
  className?: string;
  confirmation?: string;
}) {
  const [state, action, pending] = useActionState(mutate, { error: null });
  return (
    <form
      action={action}
      className={className}
      noValidate
      onSubmit={(event) => {
        if (confirmation && !window.confirm(confirmation)) event.preventDefault();
      }}
    >
      <fieldset disabled={pending}>
        {children}
        <button type="submit">{pending ? 'Working…' : label}</button>
      </fieldset>
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
