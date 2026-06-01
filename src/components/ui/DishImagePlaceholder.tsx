import React from 'react';
import { Coffee, UtensilsCrossed, Soup, Salad, Cake, Apple, GlassWater } from 'lucide-react';

interface DishImagePlaceholderProps {
  category: string;
  className?: string;
  height?: string;
}

export const DishImagePlaceholder: React.FC<DishImagePlaceholderProps> = ({
  category,
  className = '',
  height = '140px',
}) => {
  const getIcon = () => {
    const size = 32;

    switch (category) {
      case 'breakfast':
        return <Coffee size={size} strokeWidth={1.5} color="var(--shade-60)" />;
      case 'soup':
        return <Soup size={size} strokeWidth={1.5} color="var(--shade-60)" />;
      case 'vegetable':
        return <Salad size={size} strokeWidth={1.5} color="var(--shade-60)" />;
      case 'dessert':
        return <Cake size={size} strokeWidth={1.5} color="var(--shade-60)" />;
      case 'snack':
        return <Apple size={size} strokeWidth={1.5} color="var(--shade-60)" />;
      case 'drink':
        return <GlassWater size={size} strokeWidth={1.5} color="var(--shade-60)" />;
      case 'main':
      case 'starch':
      case 'side':
      case 'appetizer':
      default:
        return <UtensilsCrossed size={size} strokeWidth={1.5} color="var(--shade-60)" />;
    }
  };

  return (
    <div
      className={className}
      style={{
        width: '100%',
        height,
        backgroundColor: 'var(--canvas-cream)',
        border: '1px solid var(--hairline-light)',
        borderRadius: 'var(--radius-md)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
      }}
    >
      {getIcon()}
      <span
        style={{
          fontSize: '11px',
          fontWeight: 500,
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          color: 'var(--shade-50)',
        }}
      >
        NutriPlan Food
      </span>
    </div>
  );
};

interface DishThumbnailProps {
  imageUrl?: string | null;
  category: string;
  name: string;
  onClick?: () => void;
}

export const DishThumbnail: React.FC<DishThumbnailProps> = ({
  imageUrl,
  category,
  name,
  onClick,
}) => {
  if (imageUrl) {
    if (onClick) {
      return (
        <button
          type="button"
          className="dish-thumbnail clickable"
          onClick={(event) => {
            event.stopPropagation();
            onClick();
          }}
          aria-label={`Xem \u1ea3nh l\u1edbn m\u00f3n ${name}`}
        >
          <img
            src={imageUrl}
            alt={`\u1ea2nh m\u00f3n ${name}`}
            className="dish-thumbnail__img"
            loading="lazy"
          />
          <div className="dish-thumbnail__overlay">
            <span className="overlay-text">Xem</span>
          </div>
        </button>
      );
    }

    return (
      <div className="dish-thumbnail">
        <img
          src={imageUrl}
          alt={`\u1ea2nh m\u00f3n ${name}`}
          className="dish-thumbnail__img"
          loading="lazy"
        />
      </div>
    );
  }

  const getIcon = () => {
    const size = 18;

    switch (category) {
      case 'breakfast':
        return <Coffee size={size} strokeWidth={1.5} color="var(--shade-50)" />;
      case 'soup':
        return <Soup size={size} strokeWidth={1.5} color="var(--shade-50)" />;
      case 'vegetable':
        return <Salad size={size} strokeWidth={1.5} color="var(--shade-50)" />;
      case 'dessert':
        return <Cake size={size} strokeWidth={1.5} color="var(--shade-50)" />;
      case 'snack':
        return <Apple size={size} strokeWidth={1.5} color="var(--shade-50)" />;
      case 'drink':
        return <GlassWater size={size} strokeWidth={1.5} color="var(--shade-50)" />;
      case 'main':
      case 'starch':
      case 'side':
      case 'appetizer':
      default:
        return <UtensilsCrossed size={size} strokeWidth={1.5} color="var(--shade-50)" />;
    }
  };

  return (
    <div className="dish-thumbnail fallback" aria-hidden="true">
      {getIcon()}
    </div>
  );
};
