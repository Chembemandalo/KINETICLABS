import { Link } from 'react-router-dom';
import { Truck, Shield, BarChart3, Clock, ArrowRight, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-bg-base text-text-base font-sans selection:bg-status-intransit/30">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-bg-base/80 backdrop-blur-md border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-text-bright text-bg-sidebar flex items-center justify-center font-bold">K</div>
            <span className="font-bold text-xl tracking-tight text-white">Kinetic Labs</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-text-muted">
            <a href="#features" className="hover:text-text-bright transition-colors">Features</a>
            <a href="#about" className="hover:text-text-bright transition-colors">About</a>
            <Link to="/login" className="px-5 py-2.5 rounded-full border border-border-subtle hover:bg-white/5 transition-colors">Login</Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-40 pb-20 px-6 relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-emerald-500/5 blur-[120px] rounded-full pointer-events-none" />
        <div className="max-w-7xl mx-auto text-center relative z-10">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold uppercase tracking-widest border border-emerald-500/20 mb-6 font-mono">
              Next-Gen Fleet Management
            </span>
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-white mb-8 leading-[1.1]">
              The Intelligence Layer for <br />
              <span className="text-text-muted italic font-serif">Modern Logistics</span>
            </h1>
            <p className="text-xl text-text-muted max-w-2xl mx-auto mb-10 leading-relaxed">
              Kinetic Labs provides real-time visibility, human-verified tracking, and departmental RBAC 
              designed to scale with your fleet's complexity.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link 
                to="/login" 
                className="w-full sm:w-auto px-8 py-4 bg-text-bright text-bg-base font-bold rounded-full flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-xl shadow-white/5"
              >
                Access Dashboard <ArrowRight size={18} />
              </Link>
              <button className="w-full sm:w-auto px-8 py-4 rounded-full border border-border-subtle hover:bg-white/5 font-bold transition-all">
                Request Demo
              </button>
            </div>
          </motion.div>

          <motion.div 
             initial={{ opacity: 0, scale: 0.95 }}
             animate={{ opacity: 1, scale: 1 }}
             transition={{ delay: 0.3, duration: 0.8 }}
             className="mt-20 relative"
          >
            <div className="absolute inset-0 bg-bg-base rounded-2xl -z-10 shadow-2xl" />
            <img 
              src="https://images.unsplash.com/photo-1519003722824-194d4455a60c?q=80&w=2675&auto=format&fit=crop" 
              alt="Dashboard Preview"
              className="rounded-2xl border border-border-subtle opacity-90 hover:opacity-100 transition-opacity"
            />
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-6 border-t border-border-subtle">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="p-8 rounded-3xl bg-bg-surface border border-border-subtle hover:border-emerald-500/30 transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-6 text-emerald-400">
                <Truck size={24} />
              </div>
              <h3 className="text-xl font-bold text-white mb-4">Active Human Verification</h3>
              <p className="text-text-muted leading-relaxed">
                Eliminate tracker complacency. Our platform requires active checkpoint validation ensuring high data integrity.
              </p>
            </div>
            <div className="p-8 rounded-3xl bg-bg-surface border border-border-subtle hover:border-blue-500/30 transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center mb-6 text-blue-400">
                <Shield size={24} />
              </div>
              <h3 className="text-xl font-bold text-white mb-4">Strict Role-Based Access</h3>
              <p className="text-text-muted leading-relaxed">
                Dedicated interfaces for HR, Dispatch, Trackers, and Workshop with isolated permission layers.
              </p>
            </div>
            <div className="p-8 rounded-3xl bg-bg-surface border border-border-subtle hover:border-amber-500/30 transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center mb-6 text-amber-400">
                <BarChart3 size={24} />
              </div>
              <h3 className="text-xl font-bold text-white mb-4">Real-Time Telemetry</h3>
              <p className="text-text-muted leading-relaxed">
                Instant visibility into fuel, speed, and health metrics synced via dedicated Postgres & Redis clusters.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-24 px-6 bg-bg-surface border-y border-border-subtle relative overflow-hidden">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-16">
          <div className="flex-1">
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-8 tracking-tight">The Vision Behind <br />Kinetic Labs</h2>
            <p className="text-lg text-text-muted mb-8 leading-relaxed">
              Founded in 2024 by Daniel Chembe Mandalo, Kinetic Labs stems from the need to unify fragmented logistics data. 
              We believe that true efficiency doesn't come from automation alone, but from empowering human operators 
              with better tools.
            </p>
            <ul className="space-y-4">
              {[
                "Real-time visibility for 500+ concurrent users",
                "Advanced Postgres connection pooling via PgBouncer",
                "Reduced data inconsistency by 94%",
                "Zero-friction departmental handovers"
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-3 text-text-bright">
                  <CheckCircle2 size={20} className="text-emerald-500" />
                  <span className="text-sm font-medium">{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex-1 w-full flex items-center justify-center">
            <div className="p-12 bg-bg-base border border-border-subtle rounded-[40px] shadow-2xl relative">
               <div className="absolute -top-4 -right-4 w-24 h-24 bg-emerald-500/20 blur-2xl rounded-full" />
               <div className="text-center">
                  <Clock size={48} className="mx-auto mb-6 text-text-muted opacity-50" />
                  <div className="text-4xl font-bold text-white mb-2 tracking-tighter">42ms</div>
                  <div className="text-xs text-text-muted uppercase tracking-widest font-mono">Avg. Telemetry Latency</div>
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 text-center">
        <div className="max-w-7xl mx-auto border-t border-border-subtle pt-12">
          <div className="flex items-center justify-center gap-2 mb-6">
            <div className="w-6 h-6 rounded bg-text-bright text-bg-sidebar flex items-center justify-center font-bold text-xs">K</div>
            <span className="font-bold text-lg text-white">Kinetic Labs</span>
          </div>
          <p className="text-sm text-text-muted">
            © 2026 Kinetic Labs Technology Innovation. Lusaka, Zambia.
          </p>
        </div>
      </footer>
    </div>
  );
}
