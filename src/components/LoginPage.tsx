import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Eye, EyeOff, Lock, User, ArrowRight, Loader2 } from 'lucide-react';

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // Mimic API delay and check mock password
    setTimeout(() => {
      if (password === '12345678') {
        const role = email.toLowerCase() === 'admin@kineticlabs.co' ? 'admin' : 'officer';
        localStorage.setItem('user_role', role);
        navigate('/dashboard');
      } else {
        setError('Invalid password. Hint: JUST REMEMBER');
        setIsLoading(false);
      }
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-bg-base text-text-base flex items-center justify-center p-6 relative overflow-hidden font-sans">
      {/* Back Button */}
      <div className="absolute top-8 left-8 z-20">
        <Link to="/" className="flex items-center gap-2 text-text-muted hover:text-text-bright transition-colors text-sm font-medium group">
          <ArrowRight className="rotate-180 group-hover:-translate-x-1 transition-transform" size={18} />
          Back to Home
        </Link>
      </div>

      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/5 blur-[100px] rounded-full pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-[420px] bg-bg-surface border border-border-subtle rounded-3xl p-8 shadow-2xl relative z-10"
      >
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 mb-6 pointer-events-none">
            <div className="w-10 h-10 rounded-xl bg-text-bright text-bg-sidebar flex items-center justify-center font-bold text-lg">K</div>
          </div>
          <h1 className="text-2xl font-bold text-text-bright mb-2">Welcome Back</h1>
          <p className="text-sm text-text-muted">Enter your credentials to access the fleet console</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted uppercase tracking-wider px-1">Email / Username</label>
            <div className="relative group">
              <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-text-bright transition-colors" />
              <input 
                type="text" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-bg-sidebar border border-border-subtle rounded-2xl py-3.5 pl-12 pr-4 text-sm text-text-bright focus:outline-none focus:border-emerald-500/50 transition-all"
                placeholder="daniel@kineticlabs.co or admin@kineticlabs.co"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center px-1">
              <label className="text-xs font-semibold text-text-muted uppercase tracking-wider">Password</label>
              <button type="button" className="text-[10px] text-emerald-500 font-bold hover:underline">Forgot?</button>
            </div>
            <div className="relative group">
              <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-text-bright transition-colors" />
              <input 
                type={showPassword ? "text" : "password"} 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-bg-sidebar border border-border-subtle rounded-2xl py-3.5 pl-12 pr-12 text-sm text-text-bright focus:outline-none focus:border-emerald-500/50 transition-all"
                placeholder="••••••••"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-bright transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {error && <p className="text-[10px] text-red-400 font-medium px-1 mt-1">{error}</p>}
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-text-bright text-bg-base font-bold rounded-2xl py-4 flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-70 transition-all shadow-xl shadow-white/5 active:scale-[0.98]"
          >
            {isLoading ? <Loader2 className="animate-spin" size={20} /> : <span className="flex items-center gap-2">Sign In <ArrowRight size={18} /></span>}
          </button>
        </form>

        <div className="mt-10 text-center">
          <p className="text-xs text-text-muted">
            Don't have an account? <button className="text-emerald-500 font-bold hover:underline">Contact System Admin</button>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
