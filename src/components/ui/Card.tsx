import React from 'react';

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  elevated?: boolean;
  glass?: boolean;
  chamfer?: boolean;
  chamferSize?: 'sm' | 'md' | 'lg';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
  border?: boolean;
}

const paddingClasses = {
  none: '',
  sm: 'p-3',
  md: 'p-5',
  lg: 'p-6',
};

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  elevated = false,
  glass = false,
  chamfer = false,
  chamferSize = 'md',
  padding = 'md',
  hover = false,
  border = true,
}) => {
  const baseClass = elevated ? 'panel-elevated' : glass ? 'panel-glass' : 'panel';
  const chamferClass = chamfer ? `chamfer-${chamferSize}` : '';
  const hoverClass = hover ? 'transition-all duration-200 hover:border-strong hover:shadow-lg' : '';
  const borderClass = border ? '' : 'border-0';

  return (
    <div
      className={`${baseClass} ${chamferClass} ${paddingClasses[padding]} ${hoverClass} ${borderClass} ${className}`}
    >
      {children}
    </div>
  );
};

export interface CardHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const CardHeader: React.FC<CardHeaderProps> = ({
  title,
  subtitle,
  icon,
  action,
  className = '',
}) => (
  <div className={`flex items-start justify-between gap-4 pb-4 border-b border-subtle ${className}`}>
    <div className="flex items-center gap-3">
      {icon && <span className="text-brand-primary">{icon}</span>}
      <div>
        <h3 className="font-teko text-2xl uppercase tracking-wide text-white leading-none">{title}</h3>
        {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
      </div>
    </div>
    {action && <div className="flex-shrink-0">{action}</div>}
  </div>
);

export const CardBody: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <div className={`pt-4 ${className}`}>{children}</div>;

export const CardFooter: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <div className={`mt-4 pt-4 border-t border-subtle flex items-center justify-end gap-2 ${className}`}>{children}</div>;