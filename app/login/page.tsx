import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { Radio } from "lucide-react";

export const metadata = {
  title: "Operative Login — PACKET HUNTER",
  description: "Authenticate to access the Packet Hunter cybersecurity lab.",
};

export default function LoginPage() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12">
      {/* Header section matching Section 15 specifications */}
      <div className="text-center mb-6 font-mono space-y-1">
        <div className="inline-flex items-center gap-1.5 text-xs text-cyan-400 font-bold uppercase tracking-widest">
          <Radio className="w-4 h-4 text-cyan-400" />
          <span>◈ PACKET HUNTER</span>
        </div>
        <p className="text-[11px] text-slate-500 uppercase tracking-widest">
          OPERATIVE AUTHENTICATION PORTAL
        </p>
      </div>

      <Suspense fallback={<div className="text-cyan-400 font-mono text-sm">LOADING TERMINAL...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
