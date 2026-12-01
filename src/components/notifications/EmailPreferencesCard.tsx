"use client";

import * as React from "react";
import { Mail, Check } from "lucide-react";
import { toast } from "sonner";

interface PreferencesState {
  marketingEmails: boolean;
  orderUpdates: boolean;
  securityAlerts: boolean;
}

export function EmailPreferencesCard() {
  const [prefs, setPrefs] = React.useState<PreferencesState>({
    marketingEmails: true,
    orderUpdates: true,
    securityAlerts: true,
  });
  const [loading, setLoading] = React.useState(true);
  const [savingKey, setSavingKey] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/account/email-preferences")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.preference) {
          setPrefs({
            marketingEmails: Boolean(data.preference.marketingEmails),
            orderUpdates: Boolean(data.preference.orderUpdates),
            securityAlerts: Boolean(data.preference.securityAlerts),
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const togglePref = async (key: keyof PreferencesState) => {
    const nextVal = !prefs[key];
    setPrefs((prev) => ({ ...prev, [key]: nextVal }));
    setSavingKey(key);
    try {
      const res = await fetch("/api/account/email-preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: nextVal }),
      });
      if (!res.ok) throw new Error("Failed to update");
      toast.success("Email preferences updated");
    } catch {
      setPrefs((prev) => ({ ...prev, [key]: !nextVal }));
      toast.error("Could not update email preferences");
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-neutral-200/80 p-5 shadow-sm space-y-3.5">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
          <Mail className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-neutral-900 leading-tight">
            Email Notifications
          </h3>
          <p className="text-[11px] text-neutral-500">
            Choose what updates land in your inbox
          </p>
        </div>
      </div>

      {loading ? (
        <div className="text-xs text-neutral-400 py-2">Loading preferences...</div>
      ) : (
        <div className="space-y-2.5 pt-1">
          {[
            {
              key: "marketingEmails" as const,
              label: "New Arrivals & Campus Deals",
              desc: "Periodic updates on newly uploaded products",
            },
            {
              key: "orderUpdates" as const,
              label: "Order, Chat & Escrow Updates",
              desc: "Delivery codes, payouts, and chat alerts",
            },
            {
              key: "securityAlerts" as const,
              label: "Account Security Alerts",
              desc: "Password changes and verification codes",
            },
          ].map((item) => {
            const active = prefs[item.key];
            return (
              <button
                key={item.key}
                type="button"
                disabled={savingKey === item.key}
                onClick={() => togglePref(item.key)}
                className="w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl border border-neutral-100 hover:border-neutral-200 bg-neutral-50/60 text-left transition-colors cursor-pointer"
              >
                <div>
                  <span className="text-xs font-bold text-neutral-800 block">
                    {item.label}
                  </span>
                  <span className="text-[10px] text-neutral-500 block">
                    {item.desc}
                  </span>
                </div>
                <span
                  className={`w-9 h-5 rounded-full flex items-center px-0.5 transition-colors shrink-0 ${
                    active ? "bg-emerald-600 justify-end" : "bg-neutral-300 justify-start"
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow-xs flex items-center justify-center">
                    {active && <Check className="w-2.5 h-2.5 text-emerald-600" />}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
