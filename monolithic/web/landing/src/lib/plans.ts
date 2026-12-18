// Public plan details from api/src/constant/plan.js. The API calculates the actual charge.
export const plans = [
  { name: "Starter", monthly: 499, videos: "22", duration: "3 hours", streams: "2", subscription: 75, ads: 50 },
  { name: "Growth", monthly: 999, videos: "50", duration: "5 hours", streams: "5", subscription: 80, ads: 60 },
  { name: "Unlimited", monthly: 1999, videos: "Unlimited", duration: "Unlimited", streams: "Unlimited", subscription: 85, ads: 70 },
];

export function rupees(amount: number) {
  return "₹" + amount.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}
