import { redirect } from "next/navigation";

/**
 * The app has one learner and no login, so the start page opens the
 * learning path directly; it scrolls to the lesson where you stopped.
 */
export default function MarketingPage() {
  redirect("/learn");
}
