"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Loader2, Send } from "lucide-react";
import { submitContactMessage } from "@/app/contact/actions";
import { useToast } from "@/components/Toast";
import { cn } from "@/lib/format";

const TOPICS = [
  "Suggest a creator / channel",
  "Report a broken link or mistake",
  "Feature or collaboration",
  "Video downloader feedback",
  "Something else",
] as const;

export function ContactForm() {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [customSubject, setCustomSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const isCustom = topic === "Something else";
  const subject = isCustom ? customSubject.trim() : topic;

  const emailValid = useMemo(() => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()), [email]);

  function validate(): string | null {
    if (name.trim().length < 2) return "Please enter your name (at least 2 characters).";
    if (!emailValid) return "Please enter a valid email address so we can reply.";
    if (isCustom && subject.length < 2) return "Add a short subject for your message.";
    if (message.trim().length < 10) return "Tell us a little more — at least 10 characters.";
    return null;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (sending) return;
    const problem = validate();
    if (problem) {
      setError(problem);
      toast(problem, "error");
      return;
    }
    setError(null);
    setSending(true);
    try {
      const result = await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        subject,
        message: message.trim(),
        website,
      });
      if (result.ok) {
        setSent(true);
        toast("Message sent — thank you!", "success");
        return;
      }
      setError(result.error || "Could not send your message. Please try again.");
      toast(result.error || "Could not send your message.", "error");
    } catch {
      setError("Could not send your message right now. Please try again.");
      toast("Could not send your message right now.", "error");
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div className="brut-card overflow-hidden" role="status" aria-live="polite">
        <div className="window-chrome bg-lime">
          <span className="window-dot bg-paper" />
          <span className="window-dot bg-paper" />
          <span className="window-dot bg-paper" />
          <span className="ml-2 font-mono-code text-[10px] font-bold uppercase tracking-[0.14em]">
            message_sent · thank you
          </span>
        </div>
        <div className="flex flex-col items-center px-5 py-10 text-center sm:px-8">
          <span className="flex h-16 w-16 rotate-[-4deg] items-center justify-center rounded-2xl border-brut border-ink bg-lime shadow-brut">
            <CheckCircle2 className="h-8 w-8" strokeWidth={2.6} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-2xl font-black uppercase tracking-tight">Message received!</h2>
          <p className="mt-2 max-w-md text-sm font-medium leading-relaxed text-ink/70">
            Thanks {name.trim().split(/\s+/)[0]} — your note about “{subject}” is in our inbox. We read every message and
            will reply to <span className="font-bold text-ink">{email.trim()}</span> as soon as we can.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setSent(false);
                setMessage("");
                setTopic(TOPICS[0]);
                setCustomSubject("");
                setWebsite("");
                setError(null);
              }}
              className="brut-btn bg-sun px-5 py-2.5 text-sm"
            >
              Send another message
            </button>
            <Link href="/blog" className="brut-btn bg-paper px-5 py-2.5 text-sm">
              Read the blog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="brut-card overflow-hidden" aria-label="Contact form">
      <div className="window-chrome bg-sun">
        <span className="window-dot bg-coral" />
        <span className="window-dot bg-lime" />
        <span className="window-dot bg-sky" />
        <span className="ml-2 font-mono-code text-[10px] font-bold uppercase tracking-[0.14em]">
          new_message · contact form
        </span>
      </div>

      <div className="flex flex-col gap-4 p-4 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="contact-name" className="brut-label">
                Your name
              </label>
              <span className="font-mono-code text-[10px] font-bold text-ink/45">{name.length}/100</span>
            </div>
            <input
              id="contact-name"
              name="name"
              type="text"
              autoComplete="name"
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Ananya Sharma"
              className="brut-input"
              aria-invalid={Boolean(error && name.trim().length < 2)}
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="contact-email" className="brut-label">
                Email address
              </label>
              <span className={cn("font-mono-code text-[10px] font-bold", email && !emailValid ? "text-coral" : "text-ink/45")}>
                {email && !emailValid ? "check format" : "for our reply"}
              </span>
            </div>
            <input
              id="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              maxLength={160}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="brut-input"
              aria-invalid={Boolean(email && !emailValid)}
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="contact-topic" className="brut-label">
            What is this about?
          </label>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="Message topic">
            {TOPICS.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={topic === item}
                onClick={() => setTopic(item)}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl border-2 border-ink px-3 py-2 text-left text-xs font-black leading-tight tracking-tight transition-all duration-100",
                  topic === item ? "bg-lime shadow-brut-sm" : "bg-white hover:bg-sun/50",
                )}
              >
                {item}
                {topic === item ? <span aria-hidden="true">✓</span> : null}
              </button>
            ))}
          </div>
          {isCustom ? (
            <div className="mt-2.5">
              <label htmlFor="contact-subject" className="brut-label">
                Subject
              </label>
              <input
                id="contact-subject"
                name="subject"
                type="text"
                maxLength={160}
                value={customSubject}
                onChange={(event) => setCustomSubject(event.target.value)}
                placeholder="Short subject line"
                className="brut-input"
                aria-invalid={Boolean(error && subject.length < 2)}
              />
            </div>
          ) : null}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="contact-message" className="brut-label">
              Your message
            </label>
            <span className={cn("font-mono-code text-[10px] font-bold", message.length > 3000 ? "text-coral" : "text-ink/45")}>
              {message.length}/3000
            </span>
          </div>
          <textarea
            id="contact-message"
            name="message"
            rows={6}
            maxLength={3000}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Share the creator handle or video link you want featured, describe the issue, or just say hello…"
            className="brut-input resize-y leading-relaxed"
            aria-invalid={Boolean(error && message.trim().length < 10)}
            required
          />
        </div>

        {/* Honeypot — hidden from people, tempting for bots. */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="contact-website">Website</label>
          <input
            id="contact-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </div>

        {error ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl border-2 border-ink bg-coral px-3.5 py-2.5 text-sm font-bold leading-snug shadow-brut-sm"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={3} aria-hidden="true" />
            {error}
          </p>
        ) : null}

        <div className="flex flex-col gap-3 border-t-2 border-dashed border-ink/20 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-semibold leading-snug text-ink/55">
            We only use your email to reply to this message. No newsletters, no spam.
          </p>
          <button type="submit" disabled={sending} className="brut-btn shrink-0 bg-lime px-6 py-3 text-sm">
            {sending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={3} aria-hidden="true" />
                Sending…
              </>
            ) : (
              <>
                Send Message
                <Send className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
