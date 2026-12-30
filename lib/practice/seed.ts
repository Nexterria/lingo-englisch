/** A new mix of tasks for every round. */
export const newSeed = () => Math.floor(Math.random() * 1_000_000_000);
export const serverDateKey = () => new Date().toISOString().slice(0, 10);
