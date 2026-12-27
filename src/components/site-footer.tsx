import Link from "next/link";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/logo";

const EXPLORE = [
  { href: "/courses", label: "Course library" },
  { href: "/guides", label: "Study guides" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
];

const LEARN = [
  { href: "/dashboard", label: "Today's plan" },
  { href: "/new", label: "Build a course" },
  { href: "/notes", label: "My notes" },
  { href: "/settings", label: "Settings" },
];

const LEGAL = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/about#contact", label: "Contact" },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 rounded-t-[36px] bg-chartreuse text-on-chartreuse md:mt-32 md:rounded-t-[48px]">
      <div className="page-container pb-8 pt-14 md:pt-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,2fr)]">
          <div className="max-w-sm">
            <Logo tone="light" />
            <p className="mt-5 font-display text-[1.7rem] font-semibold leading-[1.12] tracking-[-0.025em] md:text-[2rem]">
              Stop collecting tabs.
              <br />
              <span className="font-serif font-normal italic">Start finishing</span> courses.
            </p>
            <p className="mt-4 max-w-xs text-[0.92rem] leading-relaxed text-on-chartreuse/75">
              PlayToCourse reshapes public YouTube videos into focused lessons, notes and quizzes — so the
              knowledge actually stays with you.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            <FooterColumn title="Explore" links={EXPLORE} />
            <FooterColumn title="Learn" links={LEARN} />
            <FooterColumn title="Legal" links={LEGAL} />
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-on-chartreuse/15 pt-6 text-[0.82rem] text-on-chartreuse/70 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} PlayToCourse. Built for people who start things.</p>
          <div className="flex items-center gap-5">
            <p className="max-w-md">
              Videos stay hosted on YouTube and belong to their creators. PlayToCourse adds the structure around them.
            </p>
            <a
              href="#top"
              aria-label="Back to top"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-on-chartreuse/25 transition-colors hover:bg-on-chartreuse hover:text-chartreuse"
            >
              <ArrowUp className="h-4 w-4" aria-hidden />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-on-chartreuse/60">{title}</h2>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.href + link.label}>
            <Link
              href={link.href}
              className="group inline-flex items-center gap-1 text-[0.92rem] font-medium text-on-chartreuse/90 transition-colors hover:text-on-chartreuse"
            >
              {link.label}
              <ArrowUpRight
                className="h-3.5 w-3.5 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-70"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
