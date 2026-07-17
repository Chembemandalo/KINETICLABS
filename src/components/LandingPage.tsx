import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Truck, Shield, BarChart3, Clock, ArrowRight, CheckCircle2, Radio, Activity, Wifi, Gauge, Sliders, Globe, Sparkles, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import heroBg from '../assets/hero-bg.jpg';

import { TestimonialSection } from './TestimonialSection';
import { PricingSection } from './PricingSection';
import { TestimonialCarousel } from './TestimonialCarousel';
import { ProjectsSection } from './ProjectsSection';
import { PartnerSection } from './PartnerSection';
import { Footer } from './Footer';
import { CopyrightBar } from './CopyrightBar';
import { BottomNav } from './BottomNav';

const marqueeImages = [
  "https://motionsites.ai/assets/hero-space-voyage-preview-eECLH3Yc.gif",
  "https://motionsites.ai/assets/hero-portfolio-cosmic-preview-BpvWJ3Nc.gif",
  "https://motionsites.ai/assets/hero-velorah-preview-CJNTtbpd.gif",
  "https://motionsites.ai/assets/hero-asme-preview-B_nGDnTP.gif",
  "https://motionsites.ai/assets/hero-transform-data-preview-Cx5OU29N.gif",
  "https://motionsites.ai/assets/hero-aethera-preview-DknSlcTa.gif",
  "https://motionsites.ai/assets/hero-orbit-web3-preview-BXt4OttD.gif",
  "https://motionsites.ai/assets/hero-nexora-preview-cx5HmUgo.gif"
];

const marqueeList = [...marqueeImages, ...marqueeImages];

export function LandingPage() {
  const [speed, setSpeed] = useState(72);
  const [autoOptimize, setAutoOptimize] = useState(true);
  const [satelliteLink, setSatelliteLink] = useState(true);

  // Dynamic calculations for our telemetry cockpit:
  const baseFuel = 6.2;
  const speedFactor = (speed * speed) * 0.00075;
  const optimizationDiscount = autoOptimize ? 1.2 : 0.0;
  const fuelRate = Math.max(5.2, baseFuel + speedFactor - optimizationDiscount).toFixed(1);

  // Time saved / ETA calculation
  const timeSaved = Math.round((speed - 60) * 0.4);

  return (
    <div className="min-h-screen bg-white text-[#051A24] font-sans selection:bg-[#051A24]/10 overflow-x-hidden relative pb-24">
      
      {/* 1. HERO SECTION (Original Viewport / Cockpit Layout Restored) */}
      <section className="pt-4 pb-8 px-2 sm:px-4 lg:px-6 relative overflow-hidden bg-white">
        {/* Glow ambient lights */}
        <div className="absolute top-20 left-1/4 w-[400px] h-[400px] bg-emerald-500/5 blur-[120px] rounded-full pointer-events-none -z-10 animate-pulse" style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-10 right-1/4 w-[400px] h-[400px] bg-[#f05252]/5 blur-[120px] rounded-full pointer-events-none -z-10 animate-pulse" style={{ animationDuration: '10s' }} />

        {/* Viewport Frame (Cockpit Mockup Container) */}
        <div className="w-full max-w-[1650px] mx-auto rounded-[32px] border border-white/10 overflow-hidden relative shadow-2xl bg-zinc-950">
          
          {/* Viewport Background Image with Overlays */}
          <div 
            className="absolute inset-0 bg-cover bg-[position:65%_center] z-0 opacity-90 scale-[1.15] origin-[70%_center] transition-all duration-700"
            style={{ backgroundImage: `url(${heroBg})` }}
          />
          {/* Custom Left Gradient Vignette for Readability */}
          <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/95 via-zinc-950/80 to-transparent z-10" />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-transparent to-transparent z-10" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,var(--color-emerald-500)/10%,transparent_50%)] z-10" />

          {/* Integrated Mockup Header Navigation */}
          <div className="w-full border-b border-white/5 px-6 py-4 flex items-center justify-between bg-zinc-950/40 backdrop-blur-md relative z-20">
            {/* Left side: Navigation pills matching layout */}
            <div className="flex items-center">
              <div className="hidden lg:flex items-center gap-2">
                <a href="#features" className="px-3.5 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-white/5 border border-white/5 hover:bg-white/10 text-white transition-all">Features</a>
                <a href="#about" className="px-3.5 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-white/5 border border-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all">About</a>
                <Link to="/login" className="px-3.5 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-white/5 border border-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all">Fleet</Link>
                <Link to="/login" className="px-3.5 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-white/5 border border-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all">Telemetry</Link>
                <Link to="/login" className="px-3.5 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-white/5 border border-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all">Settings</Link>
              </div>
            </div>

            {/* Center Tab/Notch with Official Logo */}
            <Link to="/" className="absolute top-0 left-1/2 -translate-x-1/2 px-5 sm:px-7 py-2 sm:py-2.5 bg-zinc-900 border-b border-x border-white/10 rounded-b-2xl flex items-center gap-2.5 shadow-xl z-30 hover:bg-zinc-800/80 transition-all">
              <svg width="22" height="15" viewBox="0 0 28 18" fill="none" className="text-white shrink-0">
                <path d="M1 4h5M0 9h6M1 14h4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M8 3h11a1 1 0 0 1 1 1v9h2v-3l3-1 2 2v2.5H28v1H24a2 2 0 0 1-4 0H12a2 2 0 0 1-4 0H8V3z" fill="currentColor" />
                <circle cx="10" cy="14" r="1.5" fill="currentColor" />
                <circle cx="22" cy="14" r="1.5" fill="currentColor" />
              </svg>
              <span className="font-extrabold text-sm sm:text-base tracking-tight text-white font-sans whitespace-nowrap">Kinetic Labs</span>
            </Link>

            {/* Right actions matching layout buttons */}
            <div className="flex items-center gap-2.5">
              <Link to="/login" className="px-4 py-1.5 rounded-full bg-white text-[11px] font-bold text-black hover:bg-zinc-200 transition-all shadow-sm">
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-1.5 rounded-full bg-[#f05252] text-[11px] font-bold text-white hover:bg-[#de3d3d] transition-all shadow-sm shadow-[#f05252]/10"
              >
                Request Demo
              </Link>
            </div>
          </div>

          {/* Cockpit Viewport Main Body */}
          <div className="w-full px-6 pt-12 pb-8 md:pt-16 md:pb-10 lg:px-12 flex flex-col justify-between min-h-[680px] lg:min-h-[750px] relative z-20">
            
            {/* Upper Content Area */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-auto">
              
              {/* Left Column: Hero Text Copy */}
              <div className="lg:col-span-7 flex flex-col text-left">
                {/* Monospace Badge */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                  className="self-start inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase tracking-widest border border-emerald-500/20 mb-5 font-mono"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Intelligence & Control Layer
                </motion.div>

                {/* Display Headline */}
                <motion.h1 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                  className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white mb-5 leading-[1.08] font-sans hero-title-shadow"
                >
                  The Intelligence Layer <br />
                  for <span className="text-white/60 italic font-serif">Modern Logistics</span>
                </motion.h1>

                {/* Body Text */}
                <motion.p 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="text-sm sm:text-base text-white/80 max-w-lg mb-8 leading-relaxed"
                >
                  Kinetic Labs provides real-time visibility, human-verified tracking, and departmental RBAC designed to scale with your fleet's complexity.
                </motion.p>

                {/* Single CTA Button - Pill shaped, solid white */}
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                  className="flex items-center"
                >
                  <Link 
                    to="/register"
                    className="px-6 py-3 bg-white text-black font-bold text-xs uppercase tracking-wider rounded-full flex items-center justify-center gap-2 hover:bg-zinc-200 transition-all shadow-xl shadow-white/5 group"
                  >
                    Access Dashboard <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </Link>
                </motion.div>
              </div>

              {/* Right Column: Empty */}
              <div className="hidden lg:block lg:col-span-5" />
            </div>

            {/* Bottom HUD Bar */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pt-8 mt-12 border-t border-white/10">
              
              {/* Bottom Left: Metrics (3 columns) */}
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                className="grid grid-cols-3 gap-6 sm:gap-10 max-w-md"
              >
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-white tracking-tight font-sans">99.9%</div>
                  <div className="text-[8px] uppercase font-mono tracking-widest text-white/50 mt-1">Uptime SLA</div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-white tracking-tight font-sans">42ms</div>
                  <div className="text-[8px] uppercase font-mono tracking-widest text-white/50 mt-1">Avg Latency</div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-white tracking-tight font-sans">500+</div>
                  <div className="text-[8px] uppercase font-mono tracking-widest text-white/50 mt-1">Active Trucks</div>
                </div>
              </motion.div>

              {/* Bottom Right: Sleek, horizontal control bar widget */}
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.45 }}
                className="glass-cockpit rounded-2xl p-2.5 flex flex-wrap items-center gap-4 text-white shadow-2xl relative"
              >
                {/* Telemetry stream status indicator dot */}
                <div className="flex items-center gap-1.5 border-r border-white/10 pr-3.5">
                  <span className={`w-2 h-2 rounded-full ${satelliteLink ? 'bg-emerald-500 beacon-dot' : 'bg-amber-500'}`} />
                  <span className="text-[9px] font-mono font-bold tracking-wider text-white">
                    TELEMETRY
                  </span>
                </div>

                {/* Circular Button 1: Auto Optimize Toggle */}
                <button 
                  onClick={() => setAutoOptimize(!autoOptimize)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all ${autoOptimize ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 shadow-md shadow-emerald-500/10' : 'bg-white/5 border-white/5 text-white/40 hover:bg-white/10 hover:border-white/10'}`}
                  title={autoOptimize ? "Dynamic Route Optimization: ACTIVE" : "Dynamic Route Optimization: OFF"}
                >
                  <Sparkles size={13} className={autoOptimize ? 'animate-pulse' : ''} />
                </button>

                {/* Circular Button 2: Satellite Link Toggle */}
                <button 
                  onClick={() => setSatelliteLink(!satelliteLink)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all ${satelliteLink ? 'bg-blue-500/20 border-blue-500/40 text-blue-400 shadow-md shadow-blue-500/10' : 'bg-white/5 border-white/5 text-white/40 hover:bg-white/10 hover:border-white/10'}`}
                  title={satelliteLink ? "Satellite Sync: LINK ACTIVE" : "Satellite Sync: UNLINKED"}
                >
                  <Globe size={13} className={satelliteLink ? 'satellite-link' : ''} />
                </button>

                {/* Engine Throttle Slider Regulator */}
                <div className="flex items-center gap-3 bg-white/5 border border-white/5 rounded-xl px-3 py-1.5">
                  <span className="text-[9px] font-mono text-white/50">Throttle:</span>
                  <input 
                    type="range" 
                    min="40" 
                    max="110" 
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="w-20 sm:w-28 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-white hover:accent-emerald-400 transition-all"
                  />
                  <span className="text-[10px] font-mono font-bold text-white min-w-[45px] text-right">
                    {speed} <span className="text-[8px] font-normal text-white/50">km/h</span>
                  </span>
                </div>

                {/* Status Box readout */}
                <div className="bg-white/5 border border-white/5 rounded-xl px-3 py-1.5 flex flex-col justify-center min-w-[110px]">
                  <span className="text-[7px] font-mono text-white/40 uppercase tracking-wide">Fuel / ETA Status</span>
                  <div className="flex justify-between items-center gap-2 mt-0.5">
                    <span className="text-[9px] font-mono font-bold text-white">
                      {fuelRate}L/100
                    </span>
                    <span className="text-[9px] font-mono text-emerald-400">
                      {timeSaved > 0 ? `-${timeSaved}m` : timeSaved < 0 ? `+${Math.abs(timeSaved)}m` : 'On Time'}
                    </span>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INFINITE MARQUEE */}
      <section className="w-full overflow-hidden mt-16 md:mt-20 mb-16 select-none bg-white">
        <div className="flex w-[200%] animate-marquee">
          {marqueeList.map((src, index) => (
            <div 
              key={index}
              className="w-[200px] md:w-[350px] lg:w-[450px] shrink-0 mx-3 rounded-2xl overflow-hidden shadow-lg aspect-[3/4] md:aspect-[16/10] bg-neutral-100"
            >
              <img 
                src={src} 
                alt={`Studio visual ${index}`} 
                className="w-full h-full object-cover select-none pointer-events-none"
                loading="lazy"
              />
            </div>
          ))}
        </div>
      </section>

      {/* 3. TESTIMONIAL QUOTE SECTION */}
      <TestimonialSection />

      {/* 4. PRICING SECTION */}
      <PricingSection />

      {/* 5. TESTIMONIAL CAROUSEL */}
      <TestimonialCarousel />

      {/* 6. PROJECTS SECTION */}
      <ProjectsSection />

      {/* 7. PARTNER SECTION */}
      <PartnerSection />

      {/* 8. FOOTER */}
      <Footer />

      {/* 9. COPYRIGHT BAR */}
      <CopyrightBar />

      {/* 10. FIXED BOTTOM NAV */}
      <BottomNav />
    </div>
  );
}

export default LandingPage;
