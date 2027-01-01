// Class names that many screens share, so that they all look the same.
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const button = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg font-semibold transition-colors ${focus}`;

export const focusStyle = focus;
export const buttonStyle = `${button} bg-brand px-5 text-white hover:bg-brand-dark disabled:bg-stone-500`;
export const quietButtonStyle = `${button} border border-ink bg-white px-4 text-sm hover:border-brand hover:text-brand disabled:text-stone-500`;
// Black, so that nobody takes it for one of the normal red buttons.
export const dangerButtonStyle = `${button} bg-ink px-5 text-white hover:bg-black disabled:bg-stone-500`;
export const fieldStyle = `mt-1.5 block min-h-11 w-full rounded-lg border border-stone-400 bg-white px-3 py-2 text-base hover:border-stone-600 ${focus}`;
export const linkStyle = `font-medium text-brand underline-offset-4 hover:underline ${focus}`;
export const labelStyle = "block text-sm font-medium";
export const hintStyle = "text-sm text-muted";
export const cardStyle = "rounded-2xl border border-ink border-b-4 bg-white p-5";
