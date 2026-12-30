import Link from "next/link";
import { ArrowLeft, BookOpenText, Download } from "lucide-react";
import { Sticker } from "@/components/Sticker";

export default function NotFound() {
  return (
    <main className="paper-grid flex min-h-screen items-center justify-center px-4 py-16">
      <div className="relative w-full max-w-lg">
        <Sticker color="#FFE14D" className="absolute -top-5 right-4 z-10" rotate={8}>
          404 · LOST IN THE LOOP
        </Sticker>
        <div className="brut-card-lg relative rounded-3xl p-6 pt-10 sm:p-10 sm:pt-12">
          <div className="window-chrome -mx-6 -mt-10 mb-6 rounded-t-[21px] bg-lime sm:-mx-10 sm:-mt-12">
            <span className="window-dot bg-coral" />
            <span className="window-dot bg-sun" />
            <span className="window-dot bg-sky" />
            <span className="ml-2 text-[11px] font-black uppercase tracking-wider">Play To Course · 404</span>
          </div>

          <div className="mx-auto mb-5 flex h-20 w-20 rotate-[-4deg] items-center justify-center rounded-2xl border-brut border-ink bg-lime shadow-brut">
            <BookOpenText className="h-11 w-11" strokeWidth={2.4} />
          </div>

          <h1 className="text-center text-4xl font-black tracking-tight sm:text-5xl">404</h1>
          <p className="mt-2 text-center text-lg font-extrabold">This page took an unscheduled coffee break.</p>
          <p className="mx-auto mt-2 max-w-sm text-center text-sm font-medium text-ink/70">
            The link you followed does not exist, or the page has moved. Head back to the blog guides and keep learning.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href="/" className="brut-btn bg-sun px-6 py-3">
              <ArrowLeft className="h-4 w-4" strokeWidth={3} /> Back to Home
            </Link>
            <Link href="/blog" className="brut-btn bg-lime px-6 py-3">
              <BookOpenText className="h-4 w-4" strokeWidth={3} /> Read the Blog
            </Link>
            <Link href="/tools/video-downloader" className="brut-btn bg-paper px-6 py-3">
              <Download className="h-4 w-4" strokeWidth={3} /> Downloader
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
