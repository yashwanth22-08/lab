import { Suspense } from "react";
import { UsernameLogin } from "@/components/auth/UsernameLogin";

export const metadata = {
  title: "Enter Lab — PACKET HUNTER",
  description: "Enter your username to access the Packet Hunter cybersecurity training lab.",
};

export default function LoginPage() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-16">
      <Suspense fallback={<div className="text-cyan-400 font-mono text-sm">Loading lab entrance...</div>}>
        <UsernameLogin />
      </Suspense>
    </div>
  );
}
