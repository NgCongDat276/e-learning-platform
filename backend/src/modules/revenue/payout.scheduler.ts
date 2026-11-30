import { revenueService } from "./revenue.service";

const CHECK_INTERVAL_MS = 30 * 60 * 1000; // Kiểm tra mỗi 30 phút
const PAYOUT_DAY_OF_MONTH = 10;
const REPORT_TIMEZONE = "Asia/Ho_Chi_Minh";

let lastProcessedCycleMonth: string | null = null;
let schedulerTimer: NodeJS.Timeout | null = null;

function getVietnamDateParts(date: Date = new Date()): {
  year: number;
  month: number;
  day: number;
  cycleMonth: string;
} {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: REPORT_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const formatted = formatter.format(date); // YYYY-MM-DD
  const [yearStr, monthStr, dayStr] = formatted.split("-");
  return {
    year: Number(yearStr),
    month: Number(monthStr),
    day: Number(dayStr),
    cycleMonth: `${yearStr}-${monthStr}`,
  };
}

async function runScheduledCheck() {
  const { day, cycleMonth } = getVietnamDateParts();

  if (day !== PAYOUT_DAY_OF_MONTH) {
    return;
  }

  if (lastProcessedCycleMonth === cycleMonth) {
    return;
  }

  try {
    const result = await revenueService.generateMonthlyPayoutCycle(cycleMonth);
    lastProcessedCycleMonth = cycleMonth;
    console.log(
      `[PayoutScheduler] Cycle ${cycleMonth} processed: created=${result.createdCount}, totalAmount=${result.totalAmount}, skippedMissingBank=${result.skippedMissingBankCount}`,
    );
  } catch (error) {
    console.error(
      `[PayoutScheduler] Failed to process cycle ${cycleMonth}:`,
      error,
    );
  }
}

/**
 * Khởi động bộ lập lịch tự động chốt chi trả cho giảng viên vào ngày 10 hàng tháng (giờ Việt Nam).
 */
export function startPayoutScheduler(): void {
  if (schedulerTimer) return;

  // Kiểm tra ngay khi khởi động server (phòng trường hợp server khởi động lại đúng ngày 10)
  void runScheduledCheck();

  schedulerTimer = setInterval(() => {
    void runScheduledCheck();
  }, CHECK_INTERVAL_MS);

  console.log(
    `📅 Monthly Payout Scheduler active (auto-runs on day ${PAYOUT_DAY_OF_MONTH} of each month, ${REPORT_TIMEZONE})`,
  );
}
