"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useId } from "react";
import { useFormStatus } from "react-dom";
import { type AuthState, login, openSampleWorkspace, signup } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/primitives";

function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : children}
    </Button>
  );
}

function Field({ label, hint, error, ...props }: Omit<React.ComponentProps<typeof Input>, "id"> & { label: string; hint?: string; error?: boolean }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-[13px] text-foreground">
        {label}
      </Label>
      <Input id={id} className="h-10" aria-invalid={error || undefined} {...props} />
      {hint && <p className="text-[12px] text-subtle">{hint}</p>}
    </div>
  );
}

function ErrorNote({ state }: { state: AuthState }) {
  if (!state?.error) return null;
  return (
    <p role="alert" className="rounded-md border border-danger/25 bg-danger-soft px-3 py-2 text-[13px] text-danger">
      {state.error}
    </p>
  );
}

function SampleSubmit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" size="lg" className="w-full" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : label}
    </Button>
  );
}

export function SampleEntry({ label = "Open the sample company" }: { label?: string }) {
  const next = useSearchParams().get("next") ?? "";
  return (
    <form action={openSampleWorkspace}>
      <input type="hidden" name="next" value={next} />
      <SampleSubmit label={label} />
    </form>
  );
}

function Divider() {
  return (
    <div className="my-6 flex items-center gap-3 text-[12px] text-subtle">
      <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
    </div>
  );
}

export function LoginForm() {
  const [state, action] = useActionState(login, undefined);
  const next = useSearchParams().get("next") ?? "";
  return (
    <>
      <h1 className="text-[26px] font-semibold tracking-[-0.03em]">Sign in</h1>
      <p className="mt-1.5 text-[14.5px] text-muted">
        New to PaperPilot?{" "}
        <Link href="/signup" className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
      <form action={action} className="mt-8 space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field name="email" type="email" label="Work email" autoComplete="email" required defaultValue={state?.fields?.email} />
        <Field name="password" type="password" label="Password" autoComplete="current-password" required error={Boolean(state?.error)} />
        <ErrorNote state={state} />
        <Submit>
          Sign in <ArrowRight />
        </Submit>
      </form>
      <Divider />
      <SampleEntry />
      <p className="mt-3 text-[12.5px] leading-relaxed text-subtle">
        A private copy of Brightline Logistics&apos; books: five months of invoices, receipts and statements, with a few problems left in for you to find.
      </p>
    </>
  );
}

export function SignupForm() {
  const [state, action] = useActionState(signup, undefined);
  return (
    <>
      <h1 className="text-[26px] font-semibold tracking-[-0.03em]">Create your workspace</h1>
      <p className="mt-1.5 text-[14.5px] text-muted">
        Already have one?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
      <form action={action} className="mt-8 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="name" label="Your name" autoComplete="name" required defaultValue={state?.fields?.name} />
          <Field name="company" label="Company" autoComplete="organization" required defaultValue={state?.fields?.company} />
        </div>
        <Field name="email" type="email" label="Work email" autoComplete="email" required defaultValue={state?.fields?.email} />
        <Field name="password" type="password" label="Password" autoComplete="new-password" minLength={8} required hint="At least 8 characters." />
        <ErrorNote state={state} />
        <Submit>
          Create workspace <ArrowRight />
        </Submit>
        <p className="text-[12.5px] leading-relaxed text-subtle">Free for 50 documents a month. No card needed.</p>
      </form>
      <Divider />
      <SampleEntry label="Look around the sample company first" />
    </>
  );
}
