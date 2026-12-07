"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import type { ActionState } from "@/app/auth/actions";

export function SubmitButton({ children, pending, className = "btn btn-primary", disabled }: { children: React.ReactNode; pending?: string; className?: string; disabled?: boolean }) {
  const { pending: isPending } = useFormStatus();
  return <button className={className} disabled={isPending || disabled} type="submit">{isPending && <LoaderCircle className="spin" size={16} aria-hidden="true" />}{isPending ? pending || "لحظة…" : children}</button>;
}

export function ActionForm({
  action,
  children,
  className,
  initialState = {},
  toastMessages = true,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  initialState?: ActionState;
  toastMessages?: boolean;
}) {
  const [state, formAction] = useActionState(action, initialState);
  const lastMessage = useRef("");
  useEffect(() => {
    const message = state.error || state.success;
    if (!toastMessages || !message || lastMessage.current === message) return;
    lastMessage.current = message;
    if (state.error) toast.error(state.error, { duration: 6000 });
    else toast.success(state.success, { duration: 5000 });
  }, [state, toastMessages]);
  return <form action={formAction} className={className}>{children}{state.error && <p className="form-message error" role="alert">{state.error}</p>}{state.success && <p className="form-message success" role="status">{state.success}</p>}</form>;
}

export function Honeypot() {
  return <div className="hp-field" aria-hidden="true"><label>الموقع<input name="website" tabIndex={-1} autoComplete="off" /></label></div>;
}
