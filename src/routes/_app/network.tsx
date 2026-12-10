import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/mission/primitives";
import { NetworkPage } from "@/components/mission/Network";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/network")({
  head: () =>
    pageHead("co-fndr", "Co-founders, roles, student projects and expert help from the network."),
  component: Network,
});

function Network() {
  return (
    <div>
      <PageHeader
        title="co-fndr"
        description="Ask the Tayside founder network for a co-founder, a hire, a student project or an expert."
      />
      <NetworkPage />
    </div>
  );
}
