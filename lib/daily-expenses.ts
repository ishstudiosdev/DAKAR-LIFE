export type ExpenseLine = { id: string; label: string; amount: number };

export function dailyExpenses(hasVehicle: boolean, vehicleUpkeep = 900): ExpenseLine[] {
  return [
    { id: "food", label: "Courses essentielles", amount: 1200 },
    { id: "utilities", label: "Eau & électricité", amount: 650 },
    { id: "phone", label: "Forfait téléphone", amount: 300 },
    hasVehicle
      ? { id: "transport", label: "Entretien véhicule", amount: Math.max(900, vehicleUpkeep) }
      : { id: "transport", label: "Transport quotidien", amount: 450 },
  ];
}

export const expenseTotal = (lines: ExpenseLine[]) => lines.reduce((sum, line) => sum + line.amount, 0);

export function settleDailyExpenses(
  balance: number,
  lastExpenseDate: string | null | undefined,
  today: string,
  hasVehicle: boolean,
  vehicleUpkeep = 900,
) {
  if (lastExpenseDate === today) return null;
  if (!lastExpenseDate) return { paid: 0, due: 0, lines: dailyExpenses(hasVehicle, vehicleUpkeep), lastExpenseDate: today };
  const lines = dailyExpenses(hasVehicle, vehicleUpkeep);
  const due = expenseTotal(lines);
  return { paid: Math.max(0, Math.min(balance, due)), due, lines, lastExpenseDate: today };
}
