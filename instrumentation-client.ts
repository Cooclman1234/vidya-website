import { startAnalytics } from "@/lib/analytics"

/**
 * This file is part of the first client chunk the browser parses, so it must
 * stay small. It schedules the analytics load; it does not perform it — see
 * lib/analytics for why, and for the tradeoff that buys.
 */
startAnalytics()
