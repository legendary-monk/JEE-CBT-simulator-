import React from 'react';
import {
  GlassMenu,
  GlassMenuContent,
  GlassMenuItem,
  GlassMenuSeparator,
  GlassMenuTrigger,
} from './glass-menu';

export const GlassDropdownMenu: React.FC<{
  over?: 'edge' | 'center';
  children: React.ReactNode;
}> = ({ children }) => <GlassMenu>{children}</GlassMenu>;

export const GlassDropdownMenuTrigger = GlassMenuTrigger;
export const GlassDropdownMenuContent = GlassMenuContent;
export const GlassDropdownMenuItem = GlassMenuItem;
export const GlassDropdownMenuSeparator = GlassMenuSeparator;
