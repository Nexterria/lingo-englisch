import type { PropsWithChildren } from "react";

/** Each page fades in softly when you open it (not with reduced motion). */
const MainTemplate = ({ children }: PropsWithChildren) => (
  <div className="h-full motion-safe:animate-page-in">{children}</div>
);

export default MainTemplate;
