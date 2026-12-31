// A colored square with the first letters of a company. The same company always
// gets the same color, so you recognise it in a long list.
const colors = [
  "bg-indigo-100 text-indigo-900",
  "bg-emerald-100 text-emerald-900",
  "bg-amber-100 text-amber-900",
  "bg-rose-100 text-rose-900",
  "bg-sky-100 text-sky-900",
  "bg-fuchsia-100 text-fuchsia-900",
];

export function CompanyMark({ name }: { name: string }) {
  const letters = (name.match(/[\p{L}\p{N}]+/gu) ?? ["?"])
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
  const sum = [...name].reduce((total, letter) => total + letter.codePointAt(0)!, 0);

  return (
    <span
      aria-hidden="true"
      className={`grid size-12 shrink-0 place-items-center rounded-xl font-semibold ${colors[sum % colors.length]}`}
    >
      {letters}
    </span>
  );
}
