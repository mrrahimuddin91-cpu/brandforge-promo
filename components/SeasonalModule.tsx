"use client";

import Link from "next/link";
import { addBusinessDays, formatShortDate } from "@/lib/data";
import { useToday } from "@/lib/useToday";

/**
 * Seasonal / deadline module (research §1, §8): driven by the current date,
 * so the deadline shown is always the next real one. Order-by = 7 business
 * days before the target date (standard-production estimate).
 */
export default function SeasonalModule() {
  const today = useToday();
  if (!today) {
    return (
      <section className="mx-auto max-w-7xl px-4 pb-12">
        <div className="rounded-2xl bg-navy p-6 text-white sm:p-8">
          <h2 className="text-2xl font-black">Plan ahead — don&apos;t miss your date</h2>
          <p className="mt-2 text-slate-300">
            Tell us your event date and we will show the latest day to order on
            standard production.
          </p>
        </div>
      </section>
    );
  }
  const now = today;
  const month = now.getMonth(); // 0 = Jan
  const year = now.getFullYear();

  let target: Date;
  let heading: string;
  let text: string;
  if (month === 10 || month === 11) {
    // Nov–Dec: corporate holiday gifting / Christmas
    target = new Date(year, 11, 25);
    heading = "Holiday gifting: order in time for Christmas";
    text = "Corporate gifts, onboarding kits and client thank-yous — order on standard production and have them in hand before the holidays.";
  } else if (month >= 0 && month <= 2) {
    // Jan–Mar: spring trade-show season
    target = new Date(year, 2, 15);
    heading = "Spring trade-show season is coming";
    text = "Lanyards, badges and booth giveaways for spring conferences — get your proof approved early and skip the rush fees.";
  } else if (month >= 3 && month <= 5) {
    // Apr–Jun: summer events & festivals
    target = new Date(year, 5, 1);
    heading = "Summer events & festivals";
    text = "Can coolers, wristbands and lanyards for festivals, 5Ks and summer events — order ahead of the season.";
  } else if (month >= 6 && month <= 8) {
    // Jul–Sep: back to school / fall conferences
    target = new Date(year, 8, 1);
    heading = "Back to school & fall conferences";
    text = "Student IDs, orientation kits and fall conference badges — order now so everything is in hand for day one.";
  } else {
    // Oct: fall conference peak + holiday prep
    target = new Date(year, 9, 31);
    heading = "Fall conferences peak in October";
    text = "Conference season is at its busiest — and holiday gifting orders start now. Order early to lock your date.";
  }

  const orderBy = addBusinessDays(target, -7);
  const past = orderBy < new Date(today.toDateString());

  return (
    <section className="mx-auto max-w-7xl px-4 pb-12">
      <div className="rounded-2xl bg-navy p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wide text-orange-300">
              Plan ahead — don&apos;t miss your date
            </p>
            <h2 className="mt-2 text-2xl font-black">{heading}</h2>
            <p className="mt-2 text-slate-300">{text}</p>
            <p className="mt-3 text-sm text-slate-300">
              Target in-hands date:{" "}
              <strong className="text-white">{formatShortDate(target)}</strong>
              {" · "}
              {past ? (
                <>
                  Standard order-by has passed —{" "}
                  <Link href="/get-a-quote" className="font-bold text-orange-300 underline">
                    ask about rush
                  </Link>
                  .
                </>
              ) : (
                <>
                  Order by{" "}
                  <strong className="text-white">{formatShortDate(orderBy)}</strong>{" "}
                  on standard production (estimate).
                </>
              )}
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Link
              href="/lanyards"
              className="rounded-lg bg-forge px-6 py-3 text-center font-bold text-white hover:bg-orange-600"
            >
              Shop lanyards →
            </Link>
            <Link
              href="/get-a-quote"
              className="rounded-lg border border-white/40 px-6 py-3 text-center font-bold text-white hover:bg-white/10"
            >
              Get a quote for my date
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
