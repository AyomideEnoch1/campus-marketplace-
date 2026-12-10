import { Truck, ShieldCheck, Zap, Headphones } from "lucide-react";
import { DEFAULT_TRUST_PILLARS, type TrustPillar } from "@/lib/cms";

const PILLAR_STYLES = [
  {
    icon: ShieldCheck,
    color: "bg-emerald-500 text-white shadow-sm shadow-emerald-500/20",
  },
  {
    icon: Zap,
    color: "bg-amber-400 text-neutral-950 shadow-sm shadow-amber-400/20",
  },
  {
    icon: Truck,
    color: "bg-emerald-500 text-white shadow-sm shadow-emerald-500/20",
  },
  {
    icon: Headphones,
    color: "bg-pink-500 text-white shadow-sm shadow-pink-500/20",
  },
];

export function TrustBar({ pillars }: { pillars?: TrustPillar[] }) {
  const list =
    pillars && pillars.length > 0 ? pillars.slice(0, 4) : DEFAULT_TRUST_PILLARS;

  return (
    <div className="w-[92%] sm:w-[90%] max-w-[1720px] mx-auto mt-0 sm:mt-2 mb-10 sm:mb-12 relative z-20">
      <div className="bg-white rounded-2xl md:rounded-full border border-neutral-200/80 shadow-xl shadow-neutral-900/5 p-4 sm:p-5 md:py-5 md:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 divide-y sm:divide-y-0 sm:divide-x divide-neutral-100">
          {list.map((item, idx) => {
            const style = PILLAR_STYLES[idx % PILLAR_STYLES.length];
            const Icon = style.icon;
            return (
              <div
                key={idx}
                className={`flex items-center gap-3 pt-3 sm:pt-0 ${
                  idx > 0 ? "sm:pl-6" : ""
                }`}
              >
                <div
                  className={`w-10 h-10 md:w-11 md:h-11 rounded-full ${style.color} flex items-center justify-center shrink-0 shadow-xs`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-neutral-900 leading-tight">
                    {item.title}
                  </h4>
                  <p className="text-[11px] sm:text-xs text-neutral-500 mt-0.5 leading-snug">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
