import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Button } from './Button';
import { useNavigate } from 'react-router-dom';

export function Footer() {
  const navigate = useNavigate();

  const handleStartChat = () => {
    navigate('/register');
  };

  return (
    <footer className="w-full max-w-[1200px] mx-auto px-6 py-12 border-t border-neutral-100 bg-white">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-12">
        {/* Left side: Button */}
        <div>
          <Button variant="primary" onClick={handleStartChat}>
            Start a chat
          </Button>
        </div>

        {/* Right side: Arrow & Link columns */}
        <div className="flex gap-12 items-start">
          <ArrowUpRight className="w-6 h-6 text-[#051A24] mt-1 shrink-0 hidden sm:block" />
          
          <div className="grid grid-cols-2 gap-16">
            {/* Column 1 */}
            <div className="flex flex-col gap-3">
              <a href="#projects" className="text-base text-[#051A24] font-medium hover:opacity-70 transition-all select-none">
                Services
              </a>
              <a href="#projects" className="text-base text-[#051A24] font-medium hover:opacity-70 transition-all select-none">
                Work
              </a>
              <a href="#projects" className="text-base text-[#051A24] font-medium hover:opacity-70 transition-all select-none">
                About
              </a>
            </div>

            {/* Column 2 */}
            <div className="flex flex-col gap-3">
              <a 
                href="https://x.com" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-base text-[#051A24] font-medium hover:opacity-70 transition-all select-none flex items-center gap-1"
              >
                x.com
              </a>
              <a 
                href="https://linkedin.com" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-base text-[#051A24] font-medium hover:opacity-70 transition-all select-none flex items-center gap-1"
              >
                LinkedIn
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
