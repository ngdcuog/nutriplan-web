import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'aloe' | 'pistachio';
  interactive?: boolean;
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({
  variant = 'default',
  interactive = false,
  children,
  className = '',
  ...props
}) => {
  const variantClass = variant !== 'default' ? `np-card-${variant}` : '';
  const interactiveClass = interactive ? 'np-card-interactive' : '';

  return (
    <div
      className={`np-card ${variantClass} ${interactiveClass} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
