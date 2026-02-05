import React from 'react';
import { Icon } from './Icon';

interface TopBarProps {
  title: string;
  onMenuClick: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ title, onMenuClick }) => {
  return (
    <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between border-b border-gray-200 bg-white/80 px-4 md:px-8 backdrop-blur-sm">
      <div className="flex items-center gap-4">
        <button 
          onClick={onMenuClick}
          className="flex lg:hidden items-center justify-center p-2 rounded-lg hover:bg-gray-100 text-gray-600"
        >
          <Icon name="menu" />
        </button>
        <h2 className="text-gray-900 text-lg font-bold leading-tight hidden md:block">{title}</h2>
      </div>

      <div className="flex items-center gap-3 md:gap-4">
        {/* Search Bar - Hidden on small screens */}
        <div className="hidden md:flex relative group">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 group-focus-within:text-primary transition-colors">
            <Icon name="search" className="text-[20px]" />
          </div>
          <input
            type="text"
            placeholder="Search..."
            className="h-10 w-64 rounded-lg border-none bg-gray-100 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-primary transition-shadow"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
           <button className="md:hidden flex size-10 items-center justify-center rounded-full hover:bg-gray-100 text-gray-600">
             <Icon name="search" />
          </button>
          <button className="relative flex size-10 items-center justify-center rounded-full hover:bg-gray-100 text-gray-600 transition-colors">
            <Icon name="notifications" />
            <span className="absolute top-2.5 right-2.5 size-2 rounded-full bg-red-500 ring-2 ring-white"></span>
          </button>
          
          {/* Avatar */}
          <button className="ml-1 size-10 rounded-full bg-gray-200 overflow-hidden ring-2 ring-transparent hover:ring-gray-200 transition-all">
             <img 
               src="https://picsum.photos/100/100" 
               alt="User" 
               className="h-full w-full object-cover"
             />
          </button>
        </div>
      </div>
    </header>
  );
};