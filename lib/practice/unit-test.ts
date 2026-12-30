/** The checkpoint opens after half of the lessons of a unit. */
export const checkpointFrom = (lessons: number) => Math.ceil(lessons / 2);
