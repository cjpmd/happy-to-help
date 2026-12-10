import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/mission/primitives";
import { InstitutionPage } from "@/components/mission/Spinout";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/institution")({
  head: () =>
    pageHead("Institution", "Your ventures and spinouts, and consent requests from founders."),
  component: Institution,
});

function Institution() {
  return (
    <div>
      <PageHeader
        title="Institution"
        description="Every venture you look after, the spinouts' terms, and consent requests from founders."
      />
      <InstitutionPage />
    </div>
  );
}
