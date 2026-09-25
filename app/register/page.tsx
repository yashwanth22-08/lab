import { RegisterForm } from "@/components/auth/RegisterForm";
import { Shield } from "lucide-react";

export const metadata = {
  title: "Initialize Operative — PACKET HUNTER",
  description: "Create your cybersecurity training identity to access the Packet Hunter lab.",
};

export default function RegisterPage() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12">
      {/* Header section matching Section 14 specifications */}
      <div className="text-center mb-6 font-mono space-y-1">
        <div className="inline-flex items-center gap-1.5 text-xs text-cyan-400 font-bold uppercase tracking-widest">
          <Shield className="w-4 h-4 text-cyan-400" />
          <span>◈ PACKET HUNTER</span>
        </div>
        <p className="text-[11px] text-slate-500 uppercase tracking-widest">
          CYBERSECURITY TRAINING LAB
        </p>
      </div>

      <RegisterForm />
    </div>
  );
}
