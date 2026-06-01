import React from 'react';

interface AuthMessageProps {
  variant: 'success' | 'error' | 'warning' | 'info';
  children: React.ReactNode;
}

export const AuthMessage: React.FC<AuthMessageProps> = ({ variant, children }) => {
  return <div className={`auth-message auth-message--${variant}`}>{children}</div>;
};
