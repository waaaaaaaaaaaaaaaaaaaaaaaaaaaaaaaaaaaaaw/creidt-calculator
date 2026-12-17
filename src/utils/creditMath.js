export function calculateMonthlyPayment(amount, termMonths, annualRate) {
  const principal = Number(amount);
  const months = Number(termMonths);
  const rate = Number(annualRate);

  if (!Number.isFinite(principal) || principal <= 0 || !Number.isFinite(months) || months <= 0) {
    return 0;
  }

  if (!Number.isFinite(rate) || rate <= 0) {
    return Math.round(principal / months);
  }

  const monthlyRate = rate / 100 / 12;
  const factor = Math.pow(1 + monthlyRate, months);
  const payment = (principal * (monthlyRate * factor)) / (factor - 1);

  return Math.round(payment);
}
