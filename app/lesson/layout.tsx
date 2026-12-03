import type { PropsWithChildren } from "react";

// Always read fresh progress from the database (no static prerendering).
export const dynamic = "force-dynamic";

const LessonLayout = ({ children }: PropsWithChildren) => {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-full w-full flex-col">{children}</div>
    </div>
  );
};

export default LessonLayout;
