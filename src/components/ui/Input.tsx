import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  id,
  className = '',
  ...props
}) => {
  const inputId = id || `input-${Math.random().toString(36).substring(2, 9)}`;

  return (
    <div className="form-group">
      {label && (
        <label htmlFor={inputId} className="form-label">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`np-input ${className}`}
        style={error ? { borderColor: 'var(--np-badge-danger)' } : undefined}
        {...props}
      />
      {error && (
        <span style={{ fontSize: '12px', color: '#b91c1c', marginTop: '2px' }}>
          {error}
        </span>
      )}
    </div>
  );
};
