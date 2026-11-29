"use client";

import { useState } from "react";
import Link from "next/link";
import {
  formatShortDate,
  inHandsEstimate,
  orderByDate,
  toDateInputValue,
} from "@/lib/data";
import { useToday } from "@/lib/useToday";

/**
 * Hero event-date tool (research §6, §8): the buyer enters the date they
 * need the products in hand, and sees the latest order-by date on standard
 * production — an estimate, with rush via quote. No invented per-product dates.
 */
export default function EventDateTool() {
  const today = useToday();
  const [eventDate, setEventDate] = useState("");
  const [checked, setChecked] = useState(false);

  const event = eventDate ? new Date(`${eventDate}T12:00:00`) : null;
  const orderBy = event ? orderByDate(event) : null;
  const tooSoon = orderBy && today ? orderBy < new Date(today.toDateString()) : false;
  const estimate = today ? inHandsEstimate(today) : null;

  return (
    <div className="rounded-xl bg-white p-5 text-navy shadow-lg">
      <p className="font-black">When do you need it?</p>
      <p className="mt-1 text-sm text-slate-600">
        Tell us your event date — we will show the latest day to order on
        standard production.
      </p>
      <form
        className="mt-3 flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          setChecked(true);
        }}
      >
        <label htmlFor="event-date" className="sr-only">
          Event / in-hands date
        </label>
        <input
          id="event-date"
          type="date"
          min={today ? toDateInputValue(today) : undefined}
          value={eventDate}
          onChange={(e) => {
            setEventDate(e.target.value);
            setChecked(false);
          }}
          className="h-11 flex-1 rounded-lg border border-slate-300 px-3 font-semibold"
        />
        <button
          type="submit"
          className="cursor-pointer h-11 rounded-lg bg-forge px-5 font-bold text-white hover:bg-orange-600"
        >
          Check my date →
        </button>
      </form>
      {checked && event && orderBy && (
        <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">
          {tooSoon ? (
            <p>
              <strong>{formatShortDate(event)}</strong> is very soon for
              standard production. Order by{" "}
              <strong>{formatShortDate(orderBy)}</strong> would have been the
              safe date —{" "}
              <Link href="/get-a-quote" className="font-bold text-forge underline">
                request rush in a quote
              </Link>{" "}
              and we will tell you honestly if it can make it.
            </p>
          ) : (
            <p>
              For delivery by <strong>{formatShortDate(event)}</strong>, order
              by <strong>{formatShortDate(orderBy)}</strong> on standard
              production (estimate: proof 2–4 business hours, then 1–4
              business days in production, plus shipping).{" "}
              <Link href="/lanyards" className="font-bold text-forge underline">
                Shop bestsellers that arrive in time →
              </Link>
            </p>
          )}
        </div>
      )}
      {!checked && estimate && (
        <p className="mt-3 text-xs text-slate-500">
          Ordering today? Earliest in-hands estimate{" "}
          <strong>{formatShortDate(estimate.earliest)}</strong>, typically{" "}
          <strong>{formatShortDate(estimate.typical)}</strong> — production
          starts after you approve your free proof.
        </p>
      )}
    </div>
  );
}
