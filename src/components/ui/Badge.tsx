import React from 'react';

export type BadgeVariant =
  | 'live'
  | 'warmup'
  | 'completed'
  | 'scheduled'
  | 'paused'
  | 'veto'
  | 'brand'
  | 'cyan'
  | 'gold'
  | 'emerald'
  | 'custom';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  customColor?: string;
  customBg?: string;
  customBorder?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantStyles: Record<Exclude<BadgeVariant, 'custom'>, string> = {
  live: 'badge-live',
  warmup: 'badge-warmup',
  completed: 'badge-completed',
  scheduled: 'badge-scheduled',
  paused: 'badge-paused',
  veto: 'badge-veto',
  brand: 'badge-brand',
  cyan: 'badge-cyan',
  gold: 'badge-gold',
  emerald: 'badge-emerald',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'brand',
  className = '',
  customColor,
  customBg,
  customBorder,
  leftIcon,
  rightIcon,
}) => {
  const isCustom = variant === 'custom' && (customColor || customBg || customBorder);
  const style = isCustom
    ? {
        color: customColor,
        backgroundColor: customBg,
        borderColor: customBorder,
      }
    : {};

  return (
    <span
      className={`badge ${variantStyles[variant] || variantStyles.brand} ${className}`}
      style={style}
    >
      {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
      {children}
      {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
    </span>
  );
};