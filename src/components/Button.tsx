import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'tertiary';
  children: React.ReactNode;
  className?: string;
}

export function Button({ variant = 'primary', children, className = '', style, ...props }: ButtonProps) {
  // Box shadow styles exactly as specified in the requirements
  const primaryShadow = 
    '0px 1px 2px 0px rgba(5,26,36,0.1), 0px 4px 4px 0px rgba(5,26,36,0.09), 0px 9px 6px 0px rgba(5,26,36,0.05), 0px 17px 7px 0px rgba(5,26,36,0.01), 0px 26px 7px 0px rgba(5,26,36,0), inset 0px 2px 8px 0px rgba(255,255,255,0.5)';
  
  const secondaryShadow = 
    '0px 0px 0px 0.5px rgba(0,0,0,0.05), 0px 4px 30px rgba(0,0,0,0.08)';

  // Tertiary has a white bg with combined shadow
  const tertiaryShadow = 
    '0px 1px 2px 0px rgba(5,26,36,0.1), 0px 4px 30px rgba(0,0,0,0.08)';

  let shadowStyle = {};
  let variantClasses = '';

  if (variant === 'primary') {
    shadowStyle = { boxShadow: primaryShadow };
    variantClasses = 'bg-[#051A24] text-white rounded-full hover:opacity-90 active:scale-[0.98]';
  } else if (variant === 'secondary') {
    shadowStyle = { boxShadow: secondaryShadow };
    variantClasses = 'bg-white text-[#051A24] rounded-full border-none hover:bg-neutral-50 active:scale-[0.98]';
  } else if (variant === 'tertiary') {
    shadowStyle = { boxShadow: tertiaryShadow };
    variantClasses = 'bg-white text-[#051A24] rounded-full border-none hover:bg-neutral-50 active:scale-[0.98]';
  }

  return (
    <button
      style={{ ...shadowStyle, ...style }}
      className={`px-7 py-3 font-medium text-sm md:text-base transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 select-none ${variantClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
