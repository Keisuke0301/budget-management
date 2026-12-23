"use client";

import { useMemo, useState } from "react";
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

// 型定義はpage.tsxからインポートするのが望ましいが、簡単のため再定義
interface InitialData {
  todayTime: number;
  startOfWeekTime: number;
  endOfWeekTime: number;
  startOfMonthTime: number;
  weekNumber: number;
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
    monthlyExpenses
  } = data;

  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const today = new Date(todayTime);
  const monthPeriodStart = new Date(startOfMonthTime);
  const highlightedWeek = {
    start: startOfWeek(today, { weekStartsOn: 6 }), // 土曜開始
    end: endOfWeek(today, { weekStartsOn: 6 }) // 金曜終了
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

  // カレンダーの表示範囲を計算（月の初日から週の初日まで）
  const weekOptions: StartOfWeekOptions = { weekStartsOn: 0 }; // カレンダー表示は日曜開始・土曜終了
  const calendarStart = startOfWeek(monthPeriodStart, weekOptions);
  const calendarEnd = endOfWeek(endOfMonth(monthPeriodStart), weekOptions);
  
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];

  const getDayClassName = (day: Date, hasExpense: boolean, isSelected: boolean) => {
    let classes = 'calendar-day';
    if (isSameMonth(day, monthPeriodStart)) {
      classes += ' day-in-month';
    } else {
      classes += ' day-other-month';
    }
    if (isWithinInterval(day, highlightedWeek)) {
      classes += ' day-in-week';
    }
    if (hasExpense) {
      classes += ' day-has-expense';
    }
    if (isSameDay(day, today)) {
      classes += ' day-today';
    }
    if (isSelected) {
      classes += ' day-selected';
    }
    return classes;
  };

  const selectedSummary = selectedDateKey ? dailyExpenseMap[selectedDateKey] : null;
  const selectedDateLabel = selectedDateKey
    ? format(new Date(`${selectedDateKey}T00:00:00`), "M月d日")
    : null;

  return (
    <Card className="pt-2 pb-4 gap-2">
      <CardHeader className="py-2 px-4">
        <h2 className="text-lg font-bold">
          {format(monthPeriodStart, "yyyy年 M月期")} ({`第${weekNumber}週`})
        </h2>
      </CardHeader>
      <CardContent id="calendar-container" className="pt-0 px-4 pb-0">
        <div className="calendar-weekdays">
          {weekdays.map(day => <div key={day}>{day}</div>)}
        </div>
        <div className="calendar-grid">
          {days.map(day => {
            const dateKey = format(day, "yyyy-MM-dd");
            const summary = dailyExpenseMap[dateKey];
            const hasExpense = Boolean(summary && summary.total > 0);
            const isToday = isSameDay(day, today);
            const isSelected = selectedDateKey === dateKey;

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
                className={getDayClassName(day, hasExpense, isSelected)}
              >
                <span className="calendar-day-number">{format(day, "d")}</span>
                {hasExpense ? (
                  <span
                    className={`calendar-day-amount ${isToday ? "text-white/95" : "text-indigo-600"}`}
                  >
                    {summary.total.toLocaleString()}
                  </span>
                ) : (
                  <span className="calendar-day-amount invisible" aria-hidden="true">0</span>
                )}
              </div>
            );
          })}
        </div>

        {selectedDateKey && selectedDateLabel && (
          <div className="mt-3 rounded-xl bg-slate-50 border border-slate-200/70 px-3 py-2 text-xs text-slate-700">
            <div className="flex items-center justify-between font-bold">
              <span>{selectedDateLabel}の支出</span>
              <span className="text-sm text-slate-900 tabular-nums">
                {selectedSummary ? `${selectedSummary.total.toLocaleString()}円` : "なし"}
              </span>
            </div>
            {selectedSummary && (
              <div className="mt-1 flex items-center gap-3 text-[11px] text-slate-500 tabular-nums">
                <span>🥗 食費: {selectedSummary.food.toLocaleString()}円</span>
                <span>🧻 日用品: {selectedSummary.dailyGoods.toLocaleString()}円</span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
