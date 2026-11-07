import React from 'react';

interface AppLayoutProps {
  children: React.ReactNode;
}

/**
 * The shell ground. Night field, brass graticule, one vignette — the same
 * ground the Atlas plates sit on, so the incumbent screens and the Atlas read
 * as one app rather than two.
 */
export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  return (
    <div className="shell-root h-screen [@supports(height:100dvh)]:h-[100dvh] text-white font-sans flex flex-col selection:bg-[rgba(201,162,39,0.3)] selection:text-white relative overflow-hidden">
      <div className="shell-graticule absolute inset-0 pointer-events-none z-0" aria-hidden="true" />
      {children}
    </div>
  );
};
