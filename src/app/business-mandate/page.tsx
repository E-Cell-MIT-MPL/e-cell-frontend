import type { Metadata } from "next";
import MandateLanding from "@/components/business-mandate/MandateLanding";

export const metadata: Metadata = {
  title: "Business Mandate | E-Cell MIT Manipal",
  description:
    "Business Mandate is an inter-college business competition at MES 2027. Explore the rounds, timeline, prize pool and team registration.",
};

export default function BusinessMandatePage() {
  return <MandateLanding />;
}
