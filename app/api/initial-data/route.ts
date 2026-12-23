import { getSupabaseClient } from "../../lib/supabaseClient";
import {
  startOfDay,
  endOfDay,
  startOfMonth as dfnsStartOfMonth,
  endOfMonth as dfnsEndOfMonth,
  getDay,
  subDays,
  addDays,
  getWeeksInMonth,
  isBefore,
  addMonths,
  subMonths,
} from "date-fns";
import { NextResponse } from "next/server";

// 週の開始を月曜日、終了を日曜日とする
const getWeekRange = (date: Date) => {
  const today = startOfDay(date);
  // getDay() returns 0 for Sunday, 1 for Monday, ..., 6 for Saturday.
  // If today is Monday (1), diff is 0.
  // If today is Sunday (0), diff is 6.
  const diff = today.getDay() === 0 ? 6 : today.getDay() - 1;
  const startOfWeek = subDays(today, diff);
  const endOfWeek = endOfDay(addDays(startOfWeek, 6));
  return { startOfWeek, endOfWeek };
};

const getFirstMondayOfMonth = (date: Date) => {
  let firstMonday = dfnsStartOfMonth(date);
  while (getDay(firstMonday) !== 1) {
    firstMonday = addDays(firstMonday, 1);
  }
  return firstMonday;
};

// 月の期間を「その月の最初の月曜日〜翌月の最初の月曜日の前日(日曜)」で算出
const getMonthRange = (date: Date) => {
  const today = startOfDay(date);
  const firstMonday = getFirstMondayOfMonth(today);

  let startOfMonth, endOfMonth;

  if (isBefore(today, firstMonday)) {
    // 最初の月曜日より前は前月期扱い
    startOfMonth = getFirstMondayOfMonth(subMonths(today, 1));
    endOfMonth = endOfDay(subDays(firstMonday, 1));
  } else {
    // 今月期
    startOfMonth = firstMonday;
    const firstMondayOfNextMonth = getFirstMondayOfMonth(addMonths(today, 1));
    endOfMonth = endOfDay(subDays(firstMondayOfNextMonth, 1));
  }

  const numberOfWeeks = Math.ceil((endOfMonth.getTime() - startOfMonth.getTime()) / (1000 * 60 * 60 * 24 * 7));

  return { startOfMonth, endOfMonth, numberOfWeeks };
};


export async function GET(request: Request) {
  try {
    const supabase = getSupabaseClient();
    const today = new Date();
    
    // --- 日付範囲の計算 ---
    const { startOfWeek, endOfWeek } = getWeekRange(today);
    const { startOfMonth, endOfMonth, numberOfWeeks } = getMonthRange(today);
    
    const oneDay = 24 * 60 * 60 * 1000;
    const daysFromMonthStart = Math.floor((startOfWeek.getTime() - startOfMonth.getTime()) / oneDay);
    const weekNumber = Math.floor(daysFromMonthStart / 7) + 1;

    // --- データ取得 (全クエリを並列実行) ---
    const [
      budgetsRes,
      expensesRes,
      petsRes,
      petItemsRes,
      plantsRes,
      todayChoresRes
    ] = await Promise.all([
      supabase.from("expense_budgets").select("category, amount"),
      supabase
        .from("expense_records")
        .select("created_at, category, amount")
        .gte("created_at", startOfMonth.toISOString())
        .lte("created_at", endOfMonth.toISOString()),
      supabase.from("pet_info").select("*").order("created_at", { ascending: true }),
      supabase.from("pet_items").select("*").order("display_order", { ascending: true }),
      supabase.from("plant_info").select("*").order("planting_date", { ascending: true }).order("created_at", { ascending: true }),
      supabase.from("chore_records")
        .select("category, task")
        .gte("created_at", startOfDay(today).toISOString())
        .lte("created_at", endOfDay(today).toISOString())
    ]);

    if (budgetsRes.error) throw new Error(`予算の取得に失敗: ${budgetsRes.error.message}`);
    if (expensesRes.error) throw new Error(`支出記録の取得に失敗: ${expensesRes.error.message}`);

    const expense_budgets = budgetsRes.data || [];
    const expenses = expensesRes.data || [];

    // 家事の集計
    const todayChoreCounts: Record<string, number> = {};
    if (todayChoresRes.data) {
      todayChoresRes.data.forEach(chore => {
        const key = `${chore.category}-${chore.task}`;
        todayChoreCounts[key] = (todayChoreCounts[key] || 0) + 1;
      });
    }

    // --- データ集計 ---
    const foodBudget = expense_budgets.find(b => b.category === '食費')?.amount || 0;
    const dailyGoodsBudget = expense_budgets.find(b => b.category === '日用品')?.amount || 0;

    let weeklyFoodUsage = 0;
    let weeklyDailyGoodsUsage = 0;
    let monthlyFoodUsage = 0;
    let monthlyDailyGoodsUsage = 0;

    for (const expense of expenses) {
      const expenseDate = new Date(expense.created_at);
      
      // 月次集計
      if (expense.category === '食費') monthlyFoodUsage += expense.amount;
      else if (expense.category === '日用品') monthlyDailyGoodsUsage += expense.amount;

      // 週次集計 (月次集計のために取得したデータからフィルタリング)
      if (expenseDate >= startOfWeek && expenseDate <= endOfWeek) {
        if (expense.category === '食費') weeklyFoodUsage += expense.amount;
        else if (expense.category === '日用品') weeklyDailyGoodsUsage += expense.amount;
      }
    }

    // --- レスポンス作成 ---
    // GASの戻り値の形式に合わせる
    const responseData = {
      foodBudget: foodBudget,
      dailyGoodsBudget: dailyGoodsBudget,
      weeklyFoodUsage: weeklyFoodUsage,
      weeklyDailyGoodsUsage: weeklyDailyGoodsUsage,
      monthlyFoodUsage: monthlyFoodUsage,
      monthlyDailyGoodsUsage: monthlyDailyGoodsUsage,
      numberOfWeeks: numberOfWeeks,
      weekNumber: weekNumber,
      todayTime: today.getTime(),
      startOfWeekTime: startOfWeek.getTime(),
      endOfWeekTime: endOfWeek.getTime(),
      startOfMonthTime: startOfMonth.getTime(),
      endOfMonthTime: endOfMonth.getTime(),
      pets: petsRes.data || [],
      petItems: petItemsRes.data || [],
      plants: plantsRes.data || [],
      todayChoreCounts: todayChoreCounts,
      monthlyExpenses: expenses
    };

    return NextResponse.json(responseData);

  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
