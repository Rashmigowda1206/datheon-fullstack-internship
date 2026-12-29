import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-16">
      <Suspense fallback={<div className="text-center text-sm text-slate-500">Loading form…</div>}>
        <AuthForm mode="register" />
      </Suspense>
    </div>
  );
}
