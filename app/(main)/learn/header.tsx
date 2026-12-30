import { PageHeader } from "@/components/ui/page-header";
import { p } from "@/lib/i18n/practice";

export const Header = ({ title }: { title: string }) => (
  <PageHeader
    title={p.dash.path}
    subtitle={title}
    back={{ href: "/learn", label: p.nav.start }}
  />
);
