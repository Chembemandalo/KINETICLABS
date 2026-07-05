import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Shield, ArrowRight } from 'lucide-react';

export function RegisterPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-bg-base text-text-base flex items-center justify-center p-6 relative overflow-hidden font-sans">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/5 blur-[100px] rounded-full pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-[420px] bg-bg-surface border border-border-subtle rounded-3xl p-8 shadow-2xl relative z-10 text-center"
      >
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-400 mb-6 mx-auto">
          <Shield size={32} />
        </div>
        <h1 className="text-2xl font-bold text-text-bright mb-2">Admin Only</h1>
        <p className="text-sm text-text-muted mb-6 leading-relaxed">
          New accounts can only be created by the system administrator.
          Contact your admin to get access to the fleet console.
        </p>

        <button    
          className="w-full bg-text-bright text-bg-base font-bold rounded-2xl py-4 flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-xl shadow-white/5 active:scale-[0.98]"
        >
          <span className="flex items-center gap-2">Back to Sign In <ArrowRight size={18} /></span>
        </button>
      </motion.div>
    </div>
  );
}
