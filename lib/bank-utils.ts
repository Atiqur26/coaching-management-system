export function formatBankMoney(value: number | string | null | undefined) {
  return Number(value || 0).toLocaleString('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function getDhakaDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function formatBankDate(value: string | null | undefined) {
  if (!value) return '—';
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = dateOnly ? new Date(`${value}T12:00:00`) : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('bn-BD', {
    timeZone: 'Asia/Dhaka',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function getBankBalance(openingBalance: number | string, transactions: any[]) {
  return transactions.reduce((balance, transaction) => {
    const amount = Number(transaction.amount || 0);
    return balance + (transaction.transaction_type === 'deposit' ? amount : -amount);
  }, Number(openingBalance || 0));
}
