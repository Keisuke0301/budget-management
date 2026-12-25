"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, ShoppingBag, Utensils } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  format,
  eachDayOfInterval,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  isWithinInterval
} from "date-fns";
import type { StartOfWeekOptions } from "date-fns";

interface MonthlyExpense {
  created_at: string;
  category: string;
  amount: number;
}

interface DailySummary {
  total: number;
  food: number;
  dailyGoods: number;
  count: number;
}

interface InitialData {
  todayTime: number;
  startOfWeekTime: number;
  endOfWeekTime: number;
  startOfMonthTime: number;
  weekNumber: number;
  monthlyFoodUsage: number;
  monthlyDailyGoodsUsage: number;
  monthlyExpenses?: MonthlyExpense[];
}

interface CalendarCardProps {
  data: InitialData;
}

export function CalendarCard({ data }: CalendarCardProps) {
  const {
    todayTime,
    startOfMonthTime,
    weekNumber,
    monthlyFoodUsage,
    monthlyDailyGoodsUsage,
    monthlyExpenses
  } = data;

  const totalMonthlyUsage = monthlyFoodUsage + monthlyDailyGoodsUsage;

  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const today = new Date(todayTime);
  const monthPeriodStart = new Date(startOfMonthTime);
  const highlightedWeek = {
    start: startOfWeek(today, { weekStartsOn: 1 }), // 月曜開始
    end: endOfWeek(today, { weekStartsOn: 1 }) // 日曜終了
  };

  // 日別の支出合計を集計 (ブラウザのローカルタイムゾーン = JST 基準)
  const dailyExpenseMap = useMemo(() => {
    const map: Record<string, DailySummary> = {};
    if (!monthlyExpenses) return map;

    for (const expense of monthlyExpenses) {
      const dateKey = format(new Date(expense.created_at), "yyyy-MM-dd");
      if (!map[dateKey]) {
        map[dateKey] = { total: 0, food: 0, dailyGoods: 0, count: 0 };
      }
      map[dateKey].total += expense.amount;
      map[dateKey].count += 1;
      if (expense.category === "食費") {
        map[dateKey].food += expense.amount;
      } else if (expense.category === "日用品") {
        map[dateKey].dailyGoods += expense.amount;
      }
    }
    return map;
  }, [monthlyExpenses]);

  // カレンダーの表示範囲を計算（日曜開始・土曜終了、その月の1日を含む週から）
  const weekOptions: StartOfWeekOptions = { weekStartsOn: 0 };
  const calendarStart = startOfWeek(startOfMonth(monthPeriodStart), weekOptions);
  const calendarEnd = endOfWeek(endOfMonth(monthPeriodStart), weekOptions);

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];

  const selectedSummary = selectedDateKey ? dailyExpenseMap[selectedDateKey] : null;
  const selectedDateLabel = selectedDateKey
    ? format(new Date(`${selectedDateKey}T00:00:00`), "M月d日")
    : null;

  return (
    <Card className="rounded-3xl border border-slate-200/70 bg-white shadow-[0_4px_20px_rgba(15,23,42,0.05)] py-0 gap-0 overflow-hidden">
      <CardHeader className="px-4 pt-2.5 pb-1.5 flex flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <CalendarDays className="size-3.5" strokeWidth={2.2} />
          </div>
          <h2 className="text-[15px] font-extrabold tracking-tight text-slate-800 truncate">
            {format(monthPeriodStart, "yyyy年 M月期")}
          </h2>
          <span className="shrink-0 rounded-full bg-indigo-50 border border-indigo-100/80 px-2 py-0.5 text-[10px] font-bold text-indigo-600 leading-none">
            第{weekNumber}週
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0 text-[10px] font-semibold text-slate-500">
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-sm bg-indigo-100 ring-1 ring-inset ring-indigo-300/80" />
            <span>今週</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            <span>支出</span>
          </span>
        </div>
      </CardHeader>
      <CardContent id="calendar-container" className="px-3 pb-2.5 pt-0">
        <div className="grid grid-cols-7 text-center mb-0.5">
          {weekdays.map((day, idx) => (
            <div
              key={day}
              className={`text-[10px] font-bold py-0.5 ${
                idx === 0
                  ? "text-rose-400"
                  : idx === 6
                    ? "text-sky-500"
                    : "text-slate-400"
              }`}
            >
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-0.5">
          {days.map(day => {
            const dateKey = format(day, "yyyy-MM-dd");
            const summary = dailyExpenseMap[dateKey];
            const hasExpense = Boolean(summary && summary.total > 0);
            const inMonth = isSameMonth(day, monthPeriodStart);
            const inWeek = isWithinInterval(day, highlightedWeek);
            const isToday = isSameDay(day, today);
            const isSelected = selectedDateKey === dateKey;
            const dayOfWeek = day.getDay();

            const cellStateClass = isToday
              ? "bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-[0_4px_12px_-3px_rgba(79,70,229,0.55)] font-extrabold"
              : inWeek
                ? "bg-indigo-50/95 ring-1 ring-inset ring-indigo-200/80 hover:bg-indigo-100/80"
                : "hover:bg-slate-50";

            const numberColorClass = isToday
              ? "text-white"
              : !inMonth
                ? "text-slate-300"
                : dayOfWeek === 0
                  ? "text-rose-500"
                  : dayOfWeek === 6
                    ? "text-sky-600"
                    : "text-slate-700";

            const selectedRingClass = isSelected
              ? isToday
                ? "ring-2 ring-indigo-300 ring-offset-1"
                : "ring-2 ring-indigo-500 bg-white shadow-sm"
              : "";

            return (
              <div
                key={dateKey}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedDateKey(prev => (prev === dateKey ? null : dateKey))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedDateKey(prev => (prev === dateKey ? null : dateKey));
                  }
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[34px] px-0.5 py-0.5 rounded-lg select-none cursor-pointer transition-all duration-150 active:scale-[0.95] ${cellStateClass} ${selectedRingClass}`}
              >
                {hasExpense && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-0.5 right-0.5 size-1.5 rounded-full ${
                      isToday
                        ? "bg-emerald-300 ring-1 ring-white/80"
                        : inMonth
                          ? "bg-emerald-500"
                          : "bg-emerald-300/70"
                    }`}
                  />
                )}
                <span className={`text-[12px] leading-none font-semibold tabular-nums ${numberColorClass}`}>
                  {format(day, "d")}
                </span>
                {hasExpense ? (
                  <span
                    className={`text-[8px] font-bold leading-none tracking-tight tabular-nums max-w-full truncate rounded px-1 py-px ${
                      isToday
                        ? "bg-white/20 text-white"
                        : inMonth
                          ? "bg-emerald-500/12 text-emerald-700"
                          : "bg-emerald-500/8 text-emerald-500/70"
                    }`}
                  >
                    {summary.total.toLocaleString()}
                  </span>
                ) : (
                  <span className="text-[8px] leading-none py-px invisible" aria-hidden="true">0</span>
                )}
              </div>
            );
          })}
        </div>

        <AnimatePresence initial={false}>
          {selectedDateKey && selectedDateLabel && (
            <motion.div
              key="selected-day-summary"
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: "auto", marginTop: 12 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="rounded-2xl bg-slate-50/90 border border-slate-200/70 px-3.5 py-2.5 text-xs text-slate-700">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-600">{selectedDateLabel}の支出</span>
                  <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                    {selectedSummary ? `${selectedSummary.total.toLocaleString()}円` : "記録なし"}
                  </span>
                </div>
                {selectedSummary && (
                  <div className="mt-1.5 flex items-center gap-3 text-[11px] font-medium text-slate-500 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Utensils className="size-3 text-emerald-500" strokeWidth={2.3} />
                      食費 {selectedSummary.food.toLocaleString()}円
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ShoppingBag className="size-3 text-sky-500" strokeWidth={2.3} />
                      日用品 {selectedSummary.dailyGoods.toLocaleString()}円
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-2xl bg-slate-50/90 border border-slate-200/70 px-3.5 py-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-bold text-slate-500">今月期の支出</span>
            <span className="text-sm font-extrabold text-slate-900 tabular-nums">
              {totalMonthlyUsage.toLocaleString()}
              <span className="text-[11px] font-bold text-slate-600 ml-0.5">円</span>
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-[11px] font-semibold text-slate-500 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Utensils className="size-3 text-emerald-500" strokeWidth={2.3} />
              {monthlyFoodUsage.toLocaleString()}円
            </span>
            <span className="inline-flex items-center gap-1">
              <ShoppingBag className="size-3 text-sky-500" strokeWidth={2.3} />
              {monthlyDailyGoodsUsage.toLocaleString()}円
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
