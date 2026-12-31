// Class names that many screens share, so that they all look the same.
const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700";

export const buttonStyle = `rounded-md bg-teal-800 px-4 py-2 font-medium text-white hover:bg-teal-700 disabled:bg-slate-500 ${focus}`;
export const quietButtonStyle = `rounded-md border border-slate-400 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-100 disabled:text-slate-500 ${focus}`;
export const dangerButtonStyle = `rounded-md bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-600 disabled:bg-slate-500 ${focus}`;
export const fieldStyle = `mt-1 block w-full rounded-md border border-slate-400 bg-white px-3 py-2 ${focus}`;
export const linkStyle = `text-teal-800 underline underline-offset-2 hover:text-teal-600 ${focus}`;
export const labelStyle = "block text-sm font-medium";
export const hintStyle = "text-sm text-slate-600";
