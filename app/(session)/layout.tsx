import type { PropsWithChildren } from "react";

export const dynamic = "force-dynamic";

/** Practice rounds fill the screen: no menu, nothing to distract. */
const SessionLayout = ({ children }: PropsWithChildren) => children;

export default SessionLayout;
