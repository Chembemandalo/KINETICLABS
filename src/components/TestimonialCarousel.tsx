import { useEffect, useRef, useState } from 'react';
import { Star, ChevronLeft, ChevronRight } from 'lucide-react';
import { useInViewAnimation } from '../hooks/useInViewAnimation';

interface Testimonial {
  name: string;
  role: string;
  company: string;
  quote: string;
  avatar: string;
}

const testimonialsData: Testimonial[] = [
  {
    name: "Marcus Anderson",
    role: "CEO",
    company: "Data.storage",
    quote: "With very little guidance the team delivered designs and dashboards that were consistently spot on. Outstanding talent.",
    avatar: "https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=150"
  },
  {
    name: "alexwu",
    role: "Founder",
    company: "Nexgate",
    quote: "Kinetic Labs led the creation of our best tracking intelligence to date! Clear communication, rapid execution.",
    avatar: "https://images.pexels.com/photos/3785079/pexels-photo-3785079.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=150"
  },
  {
    name: "James Mitchell",
    role: "VP Product",
    company: "LaunchPad",
    quote: "Working with Kinetic Labs transformed our product vision. Their telemetry features are unmatched in the industry.",
    avatar: "https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=150"
  },
  {
    name: "Rachel Foster",
    role: "Co-founder",
    company: "Nexus Labs",
    quote: "The fleet interface design quality exceeded our expectations. Our dispatchers love the new automated systems.",
    avatar: "https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=150"
  },
  {
    name: "David Zhang",
    role: "Head of Design",
    company: "Paradigm Labs",
    quote: "Incredible work from start to finish. Kinetic Labs has become our default partner for all telemetry dashboards.",
    avatar: "https://images.pexels.com/photos/2182970/pexels-photo-2182970.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=150"
  }
];

export function TestimonialCarousel() {
  const { ref: sectionRef, isInView } = useInViewAnimation();
  
  // Tripled list for infinite carousel effect
  const list = [...testimonialsData, ...testimonialsData, ...testimonialsData];
  const originalLength = testimonialsData.length;
  
  // Start at the middle set
  const [currentIndex, setCurrentIndex] = useState(originalLength);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Auto scroll logic
  useEffect(() => {
    if (isHovered) return;

    const interval = setInterval(() => {
      handleNext();
    }, 3000);

    return () => clearInterval(interval);
  }, [currentIndex, isHovered]);

  const handleNext = () => {
    if (!isTransitioning) return;
    setCurrentIndex((prev) => prev + 1);
  };

  const handlePrev = () => {
    if (!isTransitioning) return;
    setCurrentIndex((prev) => prev - 1);
  };

  // Check boundary and jump instantly (infinite effect)
  const handleTransitionEnd = () => {
    if (currentIndex >= originalLength * 2) {
      // Jump to middle set
      setIsTransitioning(false);
      setCurrentIndex(currentIndex - originalLength);
    } else if (currentIndex < originalLength) {
      // Jump to middle set
      setIsTransitioning(false);
      setCurrentIndex(currentIndex + originalLength);
    }
  };

  // Re-enable transitioning in the next tick after a silent jump
  useEffect(() => {
    if (!isTransitioning) {
      // Force repaint to make sure transition-none is applied, then re-enable transition
      const raf = requestAnimationFrame(() => {
        setIsTransitioning(true);
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [isTransitioning]);

  return (
    <section 
      ref={sectionRef as React.RefObject<HTMLDivElement>}
      className="py-20 w-full overflow-hidden bg-white select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="max-w-7xl mx-auto px-6">
        {/* Header row */}
        <div 
          className={`flex flex-col md:flex-row md:items-end justify-between gap-6 max-w-4xl ml-auto mb-12 ${
            isInView ? 'animate-fade-in-up' : 'opacity-0'
          }`}
          style={{ animationDelay: '0.1s' }}
        >
          <div>
            <h2 className="text-[32px] md:text-[40px] lg:text-[44px] leading-[1.1] font-normal text-[#0D212C] tracking-tight">
              What <span className="font-serif italic font-medium text-slate-900">builders</span> say
            </h2>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex gap-0.5">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-5 h-5 fill-black text-black" />
              ))}
            </div>
            <span className="text-sm font-semibold text-[#0D212C]">Clutch 5/5</span>
          </div>
        </div>

        {/* Carousel buttons and slider view */}
        <div className="relative w-full">
          {/* Slider Container */}
          <div className="w-full overflow-hidden">
            <div 
              ref={containerRef}
              onTransitionEnd={handleTransitionEnd}
              className="flex gap-6 w-max"
              style={{
                transition: isTransitioning ? 'transform 0.8s cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
                transform: `translateX(calc(-${currentIndex} * (min(100vw - 48px, 427.5px) + 24px)))`
              }}
            >
              {list.map((item, index) => {
                // Stagger transition opacity for active cards if needed, but standard is simpler
                return (
                  <div 
                    key={index}
                    className="w-[calc(100vw-48px)] md:w-[427.5px] shrink-0 bg-white rounded-[32px] md:rounded-[40px] px-6 md:pl-10 md:pr-16 py-8 flex flex-col justify-between min-h-[280px] border border-neutral-100"
                    style={{
                      boxShadow: '0 4px 16px rgba(0,0,0,0.08)'
                    }}
                  >
                    <div>
                      {/* Quote mark SVGs */}
                      <svg className="w-8 h-8 text-[#0D212C]/10 fill-current mb-4" viewBox="0 0 24 24">
                        <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
                      </svg>
                      
                      <p className="text-base text-[#0D212C] leading-relaxed font-normal">
                        "{item.quote}"
                      </p>
                    </div>

                    <div className="flex items-center gap-4 mt-6">
                      <img 
                        src={item.avatar} 
                        alt={item.name} 
                        className="w-12 h-12 rounded-full object-cover shadow-sm"
                      />
                      <div>
                        <h4 className="font-semibold text-sm text-[#0D212C]">{item.name}</h4>
                        <p className="text-xs text-neutral-500 flex items-center gap-1 mt-0.5">
                          <span>→</span> {item.role}, {item.company}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex gap-3 justify-center md:justify-start mt-8">
            <button 
              onClick={handlePrev}
              className="w-12 h-12 rounded-full border border-[#0D212C]/20 flex items-center justify-center text-slate-800 hover:bg-neutral-50 hover:border-slate-400 active:scale-95 transition-all cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button 
              onClick={handleNext}
              className="w-12 h-12 rounded-full border border-[#0D212C]/20 flex items-center justify-center text-slate-800 hover:bg-neutral-50 hover:border-slate-400 active:scale-95 transition-all cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
