// Only what was changed is sent. So a thing that this app does not show, or that someone else changed, is never lost.
export const changes = <T extends object>(before: T, now: T) => Object.fromEntries(Object.entries(now).filter(([name, value]) => value !== before[name as keyof T])) as Partial<T>;
