import React from 'react';
import { AlertCircle, CheckCircle2, Loader2, RefreshCcw } from 'lucide-react';
import { Button } from './Button';

interface LoadingStateProps {
  message?: string;
}

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
}

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

interface InlineNoticeProps {
  tone?: 'success' | 'warning' | 'danger' | 'info';
  title?: string;
  children: React.ReactNode;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ message = 'Đang tải dữ liệu...' }) => (
  <div className="np-feedback-state" role="status" aria-live="polite">
    <div className="np-feedback-state__icon-wrapper is-loading">
      <Loader2 size={24} className="np-feedback-state__spin" />
    </div>
    <p>{message}</p>
  </div>
);

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Không thể tải dữ liệu',
  message = 'Có lỗi xảy ra. Vui lòng thử lại.',
  onRetry
}) => (
  <div className="np-feedback-state np-feedback-state--error" role="alert">
    <div className="np-feedback-state__icon-wrapper">
      <AlertCircle size={26} />
    </div>
    <div className="np-feedback-state__content">
      <h2>{title}</h2>
      <p>{message}</p>
    </div>
    {onRetry && (
      <Button type="button" variant="outline" onClick={onRetry} className="btn-sm">
        <RefreshCcw size={14} />
        Thử lại
      </Button>
    )}
  </div>
);

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
  icon: Icon = CheckCircle2
}) => (
  <div className="np-feedback-state np-feedback-state--empty">
    <div className="np-feedback-state__icon-wrapper">
      <Icon size={26} />
    </div>
    <div className="np-feedback-state__content">
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
    {actionLabel && onAction && (
      <Button type="button" variant="primary" onClick={onAction} className="btn-sm">
        {actionLabel}
      </Button>
    )}
  </div>
);


export const PageHeader: React.FC<PageHeaderProps> = ({ eyebrow, title, description, actions }) => (
  <section className="np-page-header">
    <div>
      {eyebrow && <div className="np-page-header__eyebrow">{eyebrow}</div>}
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
    {actions && <div className="np-page-header__actions">{actions}</div>}
  </section>
);

export const InlineNotice: React.FC<InlineNoticeProps> = ({ tone = 'info', title, children }) => (
  <div className={`np-inline-notice np-inline-notice--${tone}`}>
    {title && <strong>{title}</strong>}
    <span>{children}</span>
  </div>
);
