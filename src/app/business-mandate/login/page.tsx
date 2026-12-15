import type { Metadata } from "next";
import TeamLogin from "@/components/business-mandate/TeamLogin";

export const metadata: Metadata = {
  title: "Team Login | Business Mandate",
  description: "Team portal login for Business Mandate at MES 2027.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; portal?: string; password?: string }>;
}) {
  const { error, portal, password } = await searchParams;
  return (
    <TeamLogin
      confirmationError={error === "confirmation"}
      organizerAccessError={error === "organizer-access"}
      passwordUpdated={password === "updated"}
      organizer={portal === "admin"}
    />
  );
}
