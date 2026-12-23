"use client";

import { motion } from "framer-motion";
import { ShoppingBag, Utensils, Wallet } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";

interface InitialData {
  foodBudget: number;
  dailyGoodsBudget: number;
  weeklyFoodUsage: number;
  weeklyDailyGoodsUsage: number;
  monthlyFoodUsage: number;
  monthlyDailyGoodsUsage: number;
}

interface TotalsCardProps {
  data: InitialData;
}

interface BudgetRowProps {
  label: string;
  icon: React.ReactNode;
  usage: number;
  budget: number;
  monthly: number;
  iconClassName: string;
  barGradientClassName: string;
}

function BudgetRow({
  label,
  icon,
  usage,
  budget,
  monthly,
  iconClassName,
  barGradientClassName,
}: BudgetRowProps) {
  const remaining = budget - usage;
  const isOverBudget = remaining < 0;
  const rawRatio = budget > 0 ? (usage / budget) * 100 : usage > 0 ? 100 : 0;
  const progressWidth = Math.min(Math.max(rawRatio, 0), 100);
  const roundedRatio = Math.round(rawRatio);
  const isWarning = !isOverBudget && rawRatio >= 80;

  const badgeClass = isOverBudget
    ? "bg-rose-50 text-rose-600 border-rose-200/70"
    : isWarning
      ? "bg-amber-50 text-amber-700 border-amber-200/70"
      : "bg-emerald-50 text-emerald-700 border-emerald-200/70";

  const activeBarClass = isOverBudget
    ? "from-rose-400 to-red-500"
    : isWarning
      ? "from-amber-400 to-orange-500"
      : barGradientClassName;

  const activeIconClass = isOverBudget
    ? "bg-rose-50 text-rose-500"
    : iconClassName;

  return (
    <div className="rounded-2xl bg-slate-50/75 border border-slate-100 p-3.5 transition-colors">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`flex size-8 shrink-0 items-center justify-center rounded-xl ${activeIconClass}`}
          >
            {icon}
          </div>
          <span className="text-sm font-bold text-slate-800 truncate">{label}</span>
        </div>
        <span
          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${badgeClass}`}
        >
          {isOverBudget
            ? `${Math.abs(remaining).toLocaleString()}円 超過`
            : `残り ${remaining.toLocaleString()}円`}
        </span>
      </div>

      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-1 min-w-0">
          <span
            className={`text-2xl font-extrabold tracking-tight tabular-nums leading-none ${
              isOverBudget ? "text-rose-600" : "text-slate-900"
            }`}
          >
            {usage.toLocaleString()}
          </span>
          <span
            className={`text-xs font-bold ${
              isOverBudget ? "text-rose-500" : "text-slate-600"
            }`}
          >
            円
          </span>
          <span className="text-xs font-medium text-slate-400 tabular-nums ml-0.5">
            / {budget.toLocaleString()}円
          </span>
        </div>
        <span
          className={`text-xs font-bold tabular-nums shrink-0 ${
            isOverBudget
              ? "text-rose-600"
              : isWarning
                ? "text-amber-600"
                : "text-slate-500"
          }`}
        >
          {roundedRatio}%
        </span>
      </div>

      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
        <motion.div
          className={`h-full rounded-full bg-gradient-to-r ${activeBarClass}`}
          initial={{ width: 0 }}
          animate={{ width: `${progressWidth}%` }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>

      <div className="mt-1.5 flex items-center justify-end">
        <span className="text-[11px] font-medium text-slate-400 tabular-nums">
          月間累計 {monthly.toLocaleString()}円
        </span>
      </div>
    </div>
  );
}

export function TotalsCard({ data }: TotalsCardProps) {
  const {
    foodBudget,
    dailyGoodsBudget,
    weeklyFoodUsage,
    weeklyDailyGoodsUsage,
    monthlyFoodUsage,
    monthlyDailyGoodsUsage,
  } = data;

  const totalWeeklyUsage = weeklyFoodUsage + weeklyDailyGoodsUsage;
  const totalWeeklyBudget = foodBudget + dailyGoodsBudget;

  return (
    <Card className="rounded-3xl border border-slate-200/70 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.05)] py-0 gap-0 overflow-hidden">
      <CardHeader className="px-5 pt-4 pb-3 flex flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Wallet className="size-4" strokeWidth={2.2} />
          </div>
          <h2 className="text-base font-extrabold tracking-tight text-slate-800">
            今週の予算
          </h2>
        </div>
        <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
          計 {totalWeeklyUsage.toLocaleString()} / {totalWeeklyBudget.toLocaleString()}円
        </span>
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-0 flex flex-col gap-2.5">
        <BudgetRow
          label="食費"
          icon={<Utensils className="size-4" strokeWidth={2.2} />}
          usage={weeklyFoodUsage}
          budget={foodBudget}
          monthly={monthlyFoodUsage}
          iconClassName="bg-emerald-50 text-emerald-600"
          barGradientClassName="from-emerald-400 to-teal-500"
        />
        <BudgetRow
          label="日用品"
          icon={<ShoppingBag className="size-4" strokeWidth={2.2} />}
          usage={weeklyDailyGoodsUsage}
          budget={dailyGoodsBudget}
          monthly={monthlyDailyGoodsUsage}
          iconClassName="bg-sky-50 text-sky-600"
          barGradientClassName="from-sky-400 to-indigo-500"
        />
      </CardContent>
    </Card>
  );
}
