import Link from "next/link";
import { PageFrame } from "@/components/page-frame";
import { linkStyle } from "@/components/styles";

export default function NotFound() {
  return (
    <PageFrame title="Page not found">
      <p>
        This page or job does not exist.{" "}
        <Link href="/jobs" className={linkStyle}>
          Go to the jobs list
        </Link>
      </p>
    </PageFrame>
  );
}
