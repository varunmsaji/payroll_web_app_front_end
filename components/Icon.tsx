
import React from 'react';
import * as LucideIcons from 'lucide-react';

interface IconProps {
  name: string;
  className?: string;
  filled?: boolean;
  size?: number;
}

export const Icon: React.FC<IconProps> = ({ name, className = "", filled = false, size = 20 }) => {
  // 1. Check if it is a Lucide Icon (PascalCase usually)
  // We map snake_case names to PascalCase for Lucide if needed, or assume the user passes the correct name
  
  // Helper to convert snake_case to PascalCase for Lucide lookup
  const toPascalCase = (str: string) => 
    str.replace(/(\w)(\w*)/g, (_, g1, g2) => g1.toUpperCase() + g2.toLowerCase()).replace(/_/g, '');

  const lucideName = toPascalCase(name);
  const LucideIcon = (LucideIcons as any)[lucideName] || (LucideIcons as any)[name];

  if (LucideIcon) {
    return <LucideIcon size={size} className={className} />;
  }

  // 2. Fallback to Material Symbols (for legacy support)
  return (
    <span 
      className={`material-symbols-outlined ${filled ? 'fill' : ''} ${className}`}
      style={{ fontSize: size }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
};
