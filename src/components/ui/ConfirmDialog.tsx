import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  danger = false,
  onConfirm,
  onCancel
}) => {
  if (!open) return null;

  return (
    <div className="np-modal-backdrop" onClick={onCancel}>
      <Card className="np-confirm-dialog" onClick={(event) => event.stopPropagation()}>
        <div className={`np-confirm-dialog__icon ${danger ? 'is-danger' : ''}`}>
          <AlertTriangle size={22} />
        </div>
        <div>
          <h2>{title}</h2>
          <p>{message}</p>
        </div>
        <div className="np-confirm-dialog__actions">
          <Button type="button" variant="outline" onClick={onCancel}>{cancelLabel}</Button>
          <Button type="button" variant={danger ? 'subtle' : 'primary'} onClick={onConfirm} style={danger ? { color: '#b91c1c' } : undefined}>
            {confirmLabel}
          </Button>
        </div>
      </Card>
    </div>
  );
};
