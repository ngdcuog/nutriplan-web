import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { Card } from './Card';
import { Badge } from './Badge';

interface ImagePreviewModalProps {
  isOpen: boolean;
  imageUrl: string | null;
  dishName: string;
  category: string;
  onClose: () => void;
}

const CLOSE_IMAGE_LABEL = '\u0110\u00f3ng \u1ea3nh';
const IMAGE_CAPTION = '\u1ea2nh minh h\u1ecda m\u00f3n \u0103n Vi\u1ec7t';

export const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({
  isOpen,
  imageUrl,
  dishName,
  category,
  onClose,
}) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen || !imageUrl) return null;

  return (
    <div className="np-modal-backdrop image-preview-backdrop" onClick={onClose}>
      <div className="image-preview-wrapper" onClick={(event) => event.stopPropagation()}>
        <Card className="image-preview-card">
          <button
            type="button"
            className="np-modal-close image-preview-close"
            onClick={onClose}
            aria-label={CLOSE_IMAGE_LABEL}
          >
            <X size={22} />
          </button>

          <div className="image-preview-body">
            <img
              src={imageUrl}
              alt={`\u1ea2nh m\u00f3n ${dishName}`}
              className="image-preview-large-img"
            />

            <div className="image-preview-footer">
              <div className="footer-title-row">
                <h2>{dishName}</h2>
                {category && <Badge variant="shade">{category}</Badge>}
              </div>
              <span className="footer-caption">{IMAGE_CAPTION}</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
