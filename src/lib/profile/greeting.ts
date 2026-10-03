// Time-based greeting derived locally from the client clock.
// No network call, no location data, no timezone service.

export type GreetingPeriod = 'morning' | 'afternoon' | 'evening';

export function greetingPeriodForHour(hour: number): GreetingPeriod {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  return 'evening';
}

const PERIOD_GREETINGS: Record<GreetingPeriod, string> = {
  morning: 'Good morning',
  afternoon: 'Good afternoon',
  evening: 'Good evening',
};

/** "Good morning, Nick." or the neutral fallback "Welcome back." */
export function buildGreeting(name: string | undefined, now: Date = new Date()): string {
  if (!name || name.trim().length === 0) return 'Welcome back.';
  return `${PERIOD_GREETINGS[greetingPeriodForHour(now.getHours())]}, ${name.trim()}.`;
}
