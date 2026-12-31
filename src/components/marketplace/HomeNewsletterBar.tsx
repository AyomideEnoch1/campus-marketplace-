"use client";

import * as React from "react";
import { Mail, CheckCircle2 } from "lucide-react";

export function HomeNewsletterBar() {
  const [email, setEmail] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    setSubmitted(true);
    setEmail("");
  };

  return (
    <section className="py-6 sm:py-8">
      <div className="container mx-auto px-4">
        <div className="rounded-2xl bg-[#0D261C] text-white px-5 py-6 sm:px-8 sm:py-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-md">
          {/* Left copy */}
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#EA580C]/20 border border-[#EA580C]/35 flex items-center justify-center shrink-0 text-[#F97316]">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                Get Exclusive Campus Offers &amp; Drops
              </h3>
              <p className="text-xs sm:text-sm text-emerald-100/75 mt-0.5">
                Sign up for verified campus deals, flash sales, and new arrivals straight to your inbox.
              </p>
            </div>
          </div>

          {/* Right form */}
          <div className="w-full lg:w-auto lg:min-w-[380px]">
            {submitted ? (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>You&apos;re subscribed! Watch your inbox for campus deals.</span>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Enter your email address"
                  aria-label="Email address"
                  className="flex-1 h-11 px-4 rounded-lg bg-white text-neutral-900 placeholder:text-neutral-400 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />
                <button
                  type="submit"
                  className="h-11 px-6 rounded-lg bg-[#EA580C] hover:bg-[#D94A08] text-white font-extrabold text-xs uppercase tracking-wider transition-colors shrink-0 cursor-pointer"
                >
                  Subscribe
                </button>
              </form>
            )}
            {error && (
              <p className="text-[11px] text-amber-300 mt-1.5 font-medium">{error}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
