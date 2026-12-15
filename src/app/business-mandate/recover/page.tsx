import RecoveryForm from "@/components/business-mandate/RecoveryForm";

export const metadata = { title: "Reset your password | Business Mandate", robots: { index: false } };

export default async function RecoverPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <RecoveryForm invalidLink={error === "link"} />;
}
