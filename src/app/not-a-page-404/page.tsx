import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

/** Internal target for middleware 404 rewrites (blocked admin paths). */
export default function HiddenNotFoundPage(): never {
  notFound();
}
