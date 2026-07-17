import React, { useRef, useEffect } from 'react';
import { useInViewAnimation } from '../hooks/useInViewAnimation';
import { useNavigate } from 'react-router-dom';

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

export function PartnerSection() {
  const { ref: sectionRef, isInView } = useInViewAnimation();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();
  const lastSpawnRef = useRef<number>(0);
  const imgIndexRef = useRef<number>(0);

  const handleStartChat = () => {
    navigate('/register');
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleMouseMove = (e: MouseEvent) => {
      const now = Date.now();
      // Enforce 80ms minimum throttle
      if (now - lastSpawnRef.current < 80) return;
      lastSpawnRef.current = now;

      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Create image element
      const img = document.createElement('img');
      img.src = marqueeImages[imgIndexRef.current];
      imgIndexRef.current = (imgIndexRef.current + 1) % marqueeImages.length;

      // Apply initial styling (random rotation -10 to 10 deg)
      const rotation = Math.random() * 20 - 10;
      img.style.position = 'absolute';
      img.style.left = `${x}px`;
      img.style.top = `${y}px`;
      img.style.width = '120px';
      img.style.height = '80px';
      img.style.objectFit = 'cover';
      img.style.borderRadius = '12px';
      img.style.pointerEvents = 'none';
      img.style.zIndex = '10';
      img.style.boxShadow = '0 10px 25px rgba(0,0,0,0.15)';
      img.style.transform = `translate(-50%, -50%) rotate(${rotation}deg) scale(0.5)`;
      img.style.opacity = '0';
      img.style.transition = 'all 1000ms cubic-bezier(0.4, 0, 0.2, 1)';

      container.appendChild(img);

      // Trigger animation on next frame
      requestAnimationFrame(() => {
        img.style.transform = `translate(-50%, -50%) rotate(${rotation}deg) scale(1)`;
        img.style.opacity = '1';

        // Schedule fade out and scale down
        setTimeout(() => {
          img.style.transform = `translate(-50%, -50%) rotate(${rotation + (Math.random() * 10 - 5)}deg) scale(0.2)`;
          img.style.opacity = '0';
          
          // Remove after animation completes
          setTimeout(() => {
            if (container.contains(img)) {
              container.removeChild(img);
            }
          }, 1000);
        }, 600);
      });
    };

    container.addEventListener('mousemove', handleMouseMove);
    return () => {
      container.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <section 
      ref={sectionRef as React.RefObject<HTMLDivElement>}
      className="py-12 px-6 w-full bg-white relative overflow-hidden"
    >
      <div 
        ref={containerRef}
        className={`max-w-7xl mx-auto py-36 md:py-48 rounded-[40px] border border-[#051A24]/5 flex flex-col items-center justify-center text-center relative overflow-hidden bg-white select-none ${
          isInView ? 'animate-fade-in-up' : 'opacity-0'
        }`}
        style={{ 
          animationDelay: '0.1s',
          boxShadow: '0 4px 30px rgba(0,0,0,0.03)'
        }}
      >
        {/* Background Subtle Pattern */}
        <div className="absolute inset-0 bg-radial-gradient from-neutral-50 to-transparent pointer-events-none opacity-60" />

        <div className="relative z-20 flex flex-col items-center">
          <h2 className="text-[48px] md:text-[64px] lg:text-[80px] font-normal leading-[1.1] text-[#0D212C] tracking-tight mb-12">
            Partner <span className="font-serif italic font-medium text-slate-900">with us</span>
          </h2>

          {/* CTA Button */}
          <button 
            onClick={handleStartChat}
            className="flex items-center gap-3 bg-[#051A24] text-white rounded-full pl-3 pr-8 py-2.5 hover:opacity-90 active:scale-[0.98] transition-all duration-200 cursor-pointer shadow-lg select-none"
            style={{
              boxShadow: '0px 1px 2px 0px rgba(5,26,36,0.1), 0px 4px 4px 0px rgba(5,26,36,0.09), 0px 9px 6px 0px rgba(5,26,36,0.05), 0px 17px 7px 0px rgba(5,26,36,0.01), 0px 26px 7px 0px rgba(5,26,36,0), inset 0px 2px 8px 0px rgba(255,255,255,0.5)'
            }}
          >
            <img 
              src="https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=100" 
              alt="Viktor"
              className="w-10 h-10 rounded-full object-cover border border-white/20"
            />
            <span className="font-medium text-sm md:text-base">Start chat with Viktor</span>
          </button>
        </div>
      </div>
    </section>
  );
}
