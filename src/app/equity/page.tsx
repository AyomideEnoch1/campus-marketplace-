import { EquityStatementClient } from "@/components/equity/EquityStatementClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "Equity Statement | ọjà",
  description: "Read-only personal equity statement for employees and investors.",
};

export default function EquityPortalPage({
  searchParams,
}: {
  searchParams: { previewType?: string; previewId?: string };
}) {
  return (
    <EquityStatementClient
      previewType={searchParams.previewType}
      previewId={searchParams.previewId}
    />
  );
}
