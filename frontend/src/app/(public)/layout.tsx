import { FloatingContact } from "@/components/FloatingContact";
import { ScrollEffects } from "@/components/ScrollEffects";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ScrollEffects />
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <FloatingContact />
    </>
  );
}
