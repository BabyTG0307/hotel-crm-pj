// ---------- Loyalty tier ----------
// คำนวณจากจำนวนครั้งที่เข้าพักจริง (ไม่นับ booking ที่ยกเลิก) + ยอดใช้จ่ายสะสม
export type LoyaltyTier = "Bronze" | "Silver" | "Gold" | "Platinum";

export function calcLoyaltyTier(totalStays: number, totalSpend: number): LoyaltyTier {
  if (totalStays >= 10 || totalSpend >= 3000) return "Platinum";
  if (totalStays >= 5 || totalSpend >= 1500) return "Gold";
  if (totalStays >= 2 || totalSpend >= 500) return "Silver";
  return "Bronze";
}

export const TIER_PERKS: Record<LoyaltyTier, string[]> = {
  Bronze: ["Newsletter สิทธิพิเศษ"],
  Silver: ["เช็คอินก่อนเวลา (subject to availability)", "Newsletter สิทธิพิเศษ"],
  Gold: ["อัปเกรดห้องฟรีเมื่อมีห้องว่าง", "เช็คเอาท์ล่าช้าฟรี", "เช็คอินก่อนเวลา"],
  Platinum: [
    "อัปเกรดห้องฟรีการันตี",
    "เช็คอิน/เช็คเอาท์ยืดหยุ่นเต็มที่",
    "Concierge ส่วนตัว",
  ],
};

// ---------- Guest segmentation ----------
// แบ่งกลุ่มลูกค้าเชิงพฤติกรรม เพื่อใช้ทำ CRM campaign / prioritize follow-up
export type GuestSegment =
  | "at_risk_churn" // เคยมาบ่อยแต่ห่างหายไปนาน หรือมีข้อร้องเรียนไม่ resolved
  | "high_value" // ใช้จ่ายสูง + มาซ้ำ
  | "frequent_canceler" // อัตรายกเลิกสูง
  | "new_guest" // เพิ่งมาครั้งแรก
  | "loyal_regular"; // มาซ้ำสม่ำเสมอ ไม่มีปัญหา

export function calcGuestSegment(params: {
  totalStays: number;
  cancellationRate: number; // 0-1
  openComplaints: number;
  lastStayDaysAgo: number | null; // null = ยังไม่เคยเข้าพัก
}): GuestSegment {
  const { totalStays, cancellationRate, openComplaints, lastStayDaysAgo } = params;

  if (totalStays <= 1 && (lastStayDaysAgo === null || lastStayDaysAgo < 30)) {
    return "new_guest";
  }
  if (cancellationRate >= 0.5) {
    return "frequent_canceler";
  }
  if (openComplaints > 0 && lastStayDaysAgo !== null && lastStayDaysAgo > 180) {
    return "at_risk_churn";
  }
  if (totalStays >= 5) {
    return "loyal_regular";
  }
  if (totalStays >= 3) {
    return "high_value";
  }
  return "new_guest";
}

export const SEGMENT_LABELS: Record<GuestSegment, string> = {
  at_risk_churn: "เสี่ยงเลิกใช้บริการ",
  high_value: "ลูกค้าคุณค่าสูง",
  frequent_canceler: "ยกเลิกบ่อย",
  new_guest: "ลูกค้าใหม่",
  loyal_regular: "ลูกค้าประจำ",
};

export function isCompletedStay(
  booking: { isCanceled: boolean; arrivalDate: Date; reservationStatus: string },
  now = new Date(),
) {
  return !booking.isCanceled && booking.arrivalDate <= now && booking.reservationStatus !== "No-Show";
}

export function paidAmount(payment: { amount: number; paymentStatus: string } | null) {
  return payment?.paymentStatus === "Paid" ? payment.amount : 0;
}
