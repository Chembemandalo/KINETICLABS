import { Button } from './Button';
import { useInViewAnimation } from '../hooks/useInViewAnimation';
import { useNavigate } from 'react-router-dom';

export function PricingSection() {
  const { ref: sectionRef, isInView } = useInViewAnimation();
  const navigate = useNavigate();

  const handleStartChat = () => {
    navigate('/register');
  };

  const handleHowItWorks = () => {
    navigate('/login');
  };

  return (
    <section 
      ref={sectionRef as React.RefObject<HTMLDivElement>}
      className="py-16 px-6 w-full bg-white"
    >
      <div className="max-w-4xl mx-auto flex flex-col items-center md:items-end justify-center">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
          {/* Card 1 (Dark) */}
          <div 
            className={`rounded-[40px] pl-10 pr-10 md:pr-24 pt-8 pb-10 bg-[#051A24] flex flex-col justify-between min-h-[380px] text-[#E0EBF0] ${
              isInView ? 'animate-fade-in-up' : 'opacity-0'
            }`}
            style={{ 
              animationDelay: '0.1s',
              boxShadow: 'inset 0 4px 20px 0 rgba(0, 0, 0, 0.4)'
            }}
          >
            <div>
              <h3 className="text-[22px] font-medium text-[#F6FCFF]">Monthly Partnership</h3>
              <p className="mt-4 text-sm leading-relaxed text-[#E0EBF0]/80">
                A dedicated fleet optimization team.<br />You work directly with Viktor and crew.
              </p>
            </div>
            
            <div className="mt-8">
              <div className="mb-6">
                <span className="text-3xl font-semibold text-[#F6FCFF]">$5,000</span>
                <span className="block text-xs uppercase tracking-wider text-[#E0EBF0]/60 mt-1">Monthly</span>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3">
                <Button 
                  variant="secondary" 
                  onClick={handleStartChat}
                  className="w-full sm:w-auto px-6 py-2.5 text-sm"
                >
                  Start a chat
                </Button>
                <Button 
                  variant="primary" 
                  onClick={handleHowItWorks}
                  className="w-full sm:w-auto px-6 py-2.5 text-sm bg-transparent text-[#F6FCFF] border border-[#F6FCFF]/20 hover:bg-[#F6FCFF]/10"
                  style={{ boxShadow: 'none' }}
                >
                  How it works
                </Button>
              </div>
            </div>
          </div>

          {/* Card 2 (Light) */}
          <div 
            className={`rounded-[40px] pl-10 pr-10 md:pr-24 pt-8 pb-10 bg-white border border-[#051A24]/5 flex flex-col justify-between min-h-[380px] text-[#0D212C] ${
              isInView ? 'animate-fade-in-up' : 'opacity-0'
            }`}
            style={{ 
              animationDelay: '0.2s',
              boxShadow: '0 4px 16px rgba(0,0,0,0.08)'
            }}
          >
            <div>
              <h3 className="text-[22px] font-medium text-[#0D212C]">Custom Project</h3>
              <p className="mt-4 text-sm leading-relaxed text-[#0D212C]/70">
                Fixed scope, fixed timeline.<br />Same team, same standards.
              </p>
            </div>

            <div className="mt-8">
              <div className="mb-6">
                <span className="text-3xl font-semibold text-[#0D212C]">$5,000</span>
                <span className="block text-xs uppercase tracking-wider text-[#0D212C]/60 mt-1">Minimum</span>
              </div>

              <div className="flex flex-col sm:flex-row">
                <Button 
                  variant="tertiary" 
                  onClick={handleStartChat}
                  className="w-full sm:w-auto px-6 py-2.5 text-sm"
                >
                  Start a chat
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
