import { useEffect, useRef, useState } from 'react';
import { Quote } from 'lucide-react';
import { useInViewAnimation } from '../hooks/useInViewAnimation';

export function TestimonialSection() {
  const { ref: sectionRef, isInView } = useInViewAnimation();
  const imgContainerRef = useRef<HTMLDivElement | null>(null);
  const [translateY, setTranslateY] = useState(0);

  useEffect(() => {
    let isIntersecting = false;
    let animationFrameId: number;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isIntersecting = entry.isIntersecting;
      },
      { threshold: 0 }
    );

    if (imgContainerRef.current) {
      observer.observe(imgContainerRef.current);
    }

    const handleScroll = () => {
      if (!isIntersecting || !imgContainerRef.current) return;

      cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(() => {
        const rect = imgContainerRef.current!.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        
        // Calculate relative position: 0 is entering bottom, 1 is leaving top
        const elementCenter = rect.top + rect.height / 2;
        const relativePosition = elementCenter / viewportHeight; // normalized value (usually 0 to 1)
        
        // Map from 0..1 to -100px..100px or similar (max offset 200px total: from -100px to +100px)
        const maxOffset = 100; // -100 to 100 = 200px offset range
        const offset = (relativePosition - 0.5) * -2 * maxOffset; 
        
        // Clamp offset to ensure it doesn't overshoot
        const clampedOffset = Math.max(-maxOffset, Math.min(maxOffset, offset));
        setTranslateY(clampedOffset);
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    // Run once on mount to position it correctly
    handleScroll();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <section 
      ref={sectionRef as React.RefObject<HTMLDivElement>}
      className="py-12 px-6 max-w-2xl mx-auto flex flex-col items-center text-center bg-white"
    >
      {/* Quote Icon */}
      <div 
        className={`${isInView ? 'animate-fade-in-up' : 'opacity-0'}`} 
        style={{ animationDelay: '0.1s' }}
      >
        <Quote className="w-6 h-6 text-slate-900 rotate-180" />
      </div>

      {/* Quote text */}
      <h2 
        className={`mt-6 text-[32px] md:text-[40px] lg:text-[44px] leading-[1.1] font-normal color-[#0D212C] tracking-tight ${
          isInView ? 'animate-fade-in-up' : 'opacity-0'
        }`}
        style={{ animationDelay: '0.2s' }}
      >
        'We left <span className="font-serif italic font-medium text-slate-900">Apple</span> to build the fleet intelligence platform we always wanted to work with'
      </h2>

      {/* Author */}
      <p 
        className={`mt-4 text-sm italic text-[#273C46] ${isInView ? 'animate-fade-in-up' : 'opacity-0'}`}
        style={{ animationDelay: '0.3s' }}
      >
        Viktor Oddy, Co-founder of Kinetic Labs
      </p>

      {/* Logos */}
      <div 
        className={`mt-10 flex flex-wrap items-center justify-center gap-8 md:gap-12 text-slate-900 font-medium ${
          isInView ? 'animate-fade-in-up' : 'opacity-0'
        }`}
        style={{ animationDelay: '0.4s' }}
      >
        <span className="text-2xl w-[80px]">Apple</span>
        <span className="text-2xl w-[83px] font-mono tracking-tighter">IDEO</span>
        <span className="text-2xl w-[110px] font-sans tracking-tight">Polygon</span>
      </div>

      {/* Parallax Image Container */}
      <div 
        ref={imgContainerRef}
        className={`mt-12 w-full max-w-xs aspect-[4/5] overflow-hidden rounded-2xl shadow-lg relative bg-neutral-100 ${
          isInView ? 'animate-fade-in-up' : 'opacity-0'
        }`}
        style={{ animationDelay: '0.5s' }}
      >
        <img 
          src="https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260330_103804_7aa5494f-4d5b-432e-9dc7-20715275f143.png&w=1280&q=85" 
          alt="Chris Halaska"
          className="absolute w-full h-[120%] object-cover top-[-10%] transition-transform duration-75 ease-out scale-105"
          style={{ transform: `translateY(${translateY}px)` }}
        />
      </div>
    </section>
  );
}
