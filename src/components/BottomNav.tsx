import React from 'react';
import { Button } from './Button';
import { useNavigate } from 'react-router-dom';

export function BottomNav() {
  const navigate = useNavigate();

  const handleStartChat = () => {
    navigate('/register');
  };

  return (
    <div 
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-white rounded-full pl-6 pr-2 py-2 flex items-center gap-6 border border-neutral-100/50"
      style={{
        boxShadow: '0px 2px 10px rgba(0, 0, 0, 0.06), 0px 10px 30px rgba(0, 0, 0, 0.08)'
      }}
    >
      <span className="font-serif italic font-semibold text-2xl text-[#051A24] tracking-tight select-none">
        K
      </span>
      
      <Button 
        variant="primary" 
        onClick={handleStartChat}
        className="px-5 py-2 text-xs md:text-sm h-9 md:h-10 rounded-full"
      >
        Start a chat
      </Button>
    </div>
  );
}
