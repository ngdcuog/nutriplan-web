import React from 'react';

interface BadgeProps {
  variant?: 'mint' | 'shade' | 'success' | 'danger' | 'warning';
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'shade',
  children,
  className = '',
}) => {
  return (
    <span className={`np-badge np-badge-${variant} ${className}`}>
      {children}
    </span>
  );
};
