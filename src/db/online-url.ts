// Supabase shows "postgresql://postgres.abc:[YOUR-PASSWORD]@host:6543/postgres".
// This puts the password in. Signs such as # or @ need another spelling inside an
// address, and encodeURIComponent writes it.
// The errors here never repeat the address, because it can contain the password.
// GitHub and Vercel keep the ' signs from .env.local, so they are taken off.
const withoutQuotes = (value: string) => value.trim().replace(/^(['"])(.*)\1$/, "$2");

export function buildDatabaseUrl(pastedAddress: string, pastedPassword = ""): string {
  const address = withoutQuotes(pastedAddress);
  const password = withoutQuotes(pastedPassword);
  const parts = address.match(/^postgres(?:ql)?:\/\/([\w.-]+)(?::(.*))?@([\w.-]+)(?::(\d+))?\/(\w+)(?:\?\S*)?$/);
  if (!parts) {
    throw new Error("DATABASE_URL is not right. It starts with postgresql:// and ends with /postgres.");
  }
  const [, user, oldPassword, host, port = "5432", name] = parts;
  if (/^db\..+\.supabase\.co$/.test(host)) {
    throw new Error("DATABASE_URL is the direct connection. Copy the one called Transaction pooler.");
  }
  if (password) {
    return `postgresql://${user}:${encodeURIComponent(password)}@${host}:${port}/${name}`;
  }
  if (oldPassword === "[YOUR-PASSWORD]") {
    throw new Error("DATABASE_PASSWORD is empty. Write your database password there.");
  }
  return address;
}

// Says in simple words why the online database does not open.
export function explainProblem(error: unknown): string | null {
  const texts: string[] = [];
  for (let next = error; next instanceof Error; next = next.cause) {
    texts.push(next.message, String((next as { code?: unknown }).code ?? ""));
  }
  const text = texts.join(" ");
  if (/28P01|password authentication failed|SASL/i.test(text)) {
    return "The database password is not right. Check DATABASE_PASSWORD in .env.local. A password with a $ sign does not work there.";
  }
  if (/tenant|user not found|ENOTFOUND/i.test(text)) {
    return "Supabase does not know this address. Copy DATABASE_URL again.";
  }
  if (/certificate/i.test(text)) {
    return "The certificate is not from Supabase, so the app did not connect.";
  }
  if (/timeout|ETIMEDOUT|ECONNREFUSED|ENETUNREACH|ECONNRESET/i.test(text)) {
    return "The online database does not answer. Is the Supabase project running, and do you have internet?";
  }
  return null;
}
