import { type NextRequest, NextResponse } from "next/server";
import { readLoginSettings } from "@/lib/login";
import { createAuthClient, hasAllowedLogin } from "@/server/auth";

// Runs before every page. It renews the login, which is valid for one hour at a
// time, and sends everybody without a login to the login page. It is only the
// first door: every page, action and route checks again by itself.
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const settings = readLoginSettings();
  if (settings.kind === "off") return NextResponse.next();

  let response = NextResponse.next({ request });
  const isAllowed =
    settings.kind === "on" &&
    (await hasAllowedLogin(
      createAuthClient(settings, {
        getAll: () => request.cookies.getAll(),
        setAll: (changes, headers) => {
          for (const { name, value } of changes) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of changes) response.cookies.set(name, value, options);
          for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
        },
      }),
      settings,
    ));

  const { pathname, search } = request.nextUrl;
  // An action answers by itself, because a redirect here would lose its reply.
  const isAction = request.method === "POST" && request.headers.has("next-action");
  if (isAllowed || pathname === "/login" || isAction) return response;

  // Only a real visit goes to the login page. Next.js also loads pages in advance,
  // and it would remember "go to the login" and repeat that after the login.
  const isVisit = ["document", null].includes(request.headers.get("sec-fetch-dest"));
  const isPage = request.method === "GET" && isVisit && pathname !== "/fetch-status";
  const refusal = isPage
    ? NextResponse.redirect(new URL(`/login?${new URLSearchParams({ next: pathname + search })}`, request.url))
    : new NextResponse("Please log in first.", { status: 401 });
  // An old login may have been cleared on the way.
  for (const cookie of response.cookies.getAll()) refusal.cookies.set(cookie);
  refusal.headers.set("cache-control", "no-store");
  return refusal;
}

export const config = {
  // Everything except the files that make the login page look right.
  matcher: ["/((?!_next/static/|_next/image$|icon\\.svg$).*)"],
};
