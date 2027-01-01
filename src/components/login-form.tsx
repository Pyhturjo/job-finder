"use client";

import { useActionState } from "react";
import { logIn } from "@/app/login/actions";
import { buttonStyle, fieldStyle, labelStyle } from "./styles";

export function LoginForm({ next }: { next: string }) {
  const [state, action, isRunning] = useActionState(logIn, null);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className={labelStyle}>
        Email
        <input
          type="email"
          name="email"
          required
          autoComplete="username"
          defaultValue={state?.email}
          className={`${fieldStyle} font-normal`}
        />
      </label>
      <label className={labelStyle}>
        Password
        <input
          type="password"
          name="password"
          required
          autoComplete="current-password"
          className={`${fieldStyle} font-normal`}
        />
      </label>
      <button type="submit" disabled={isRunning} className={`w-full ${buttonStyle}`}>
        {isRunning ? "Checking..." : "Log in"}
      </button>
      <p role="alert" className="problem empty:hidden">
        {!isRunning && state?.message}
      </p>
    </form>
  );
}
