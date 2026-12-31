// Class names that many screens share, so that they all look the same.
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const button = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg font-medium transition-colors ${focus}`;

export const focusStyle = focus;
export const focusOnColorStyle =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
export const buttonStyle = `${button} bg-brand px-5 text-white hover:bg-brand-dark disabled:bg-slate-500`;
export const quietButtonStyle = `${button} border border-line bg-white px-4 text-sm hover:border-brand hover:text-brand disabled:text-slate-500`;
export const dangerButtonStyle = `${button} bg-red-700 px-5 text-white hover:bg-red-600 disabled:bg-slate-500`;
export const fieldStyle = `mt-1.5 block min-h-11 w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-base hover:border-slate-600 ${focus}`;
export const linkStyle = `font-medium text-brand underline-offset-4 hover:underline ${focus}`;
export const labelStyle = "block text-sm font-medium";
export const hintStyle = "text-sm text-muted";
export const cardStyle = "rounded-2xl border border-line bg-white p-5 shadow-card";
