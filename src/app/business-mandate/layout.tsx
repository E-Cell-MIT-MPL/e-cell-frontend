import type React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HeroDots from "@/components/business-mandate/HeroDots";
import MandateBorderTracker from "@/components/business-mandate/MandateBorderTracker";

export default function BusinessMandateLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative min-h-screen bg-[#0a0a0a] text-white">
      <MandateBorderTracker />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
      >
        <HeroDots />
      </div>
      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar />
        <div className="flex-1">{children}</div>
        <Footer />
      </div>
    </div>
  );
}
