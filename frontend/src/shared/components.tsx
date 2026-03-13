import React from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, CircleDashed, Info, Radar, X } from 'lucide-react';

interface BadgeProps {
  variant: 'compliant' | 'deficit' | 'warning' | 'neutral' | 'info';
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ variant, children, className = '' }) => {
  const styles: Record<string, string> = {
    compliant: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30',
    deficit: 'bg-rose-500/10 text-rose-300 border border-rose-500/30',
    warning: 'bg-amber-500/10 text-amber-300 border border-amber-500/30',
    neutral: 'bg-ocean-700/60 text-ocean-100 border border-ocean-500/40',
    info: 'bg-cyan-500/10 text-cyan-200 border border-cyan-500/30',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium tracking-wide ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

interface CardProps {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, className = '', glow = false }) => (
  <div
    className={`rounded-2xl border border-ocean-700/70 bg-ocean-900/85 p-5 shadow-[0_10px_40px_rgba(0,0,0,0.24)] backdrop-blur-sm ${glow ? 'ring-1 ring-ocean-500/30 shadow-[0_0_0_1px_rgba(45,134,190,0.18),0_15px_50px_rgba(0,0,0,0.35)]' : ''} ${className}`}
  >
    {children}
  </div>
);

interface KpiCardProps {
  label: string;
  value: string | number;
  unit?: string;
  variant?: 'default' | 'compliant' | 'deficit' | 'warning';
  sublabel?: string;
  trend?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  unit,
  variant = 'default',
  sublabel,
  trend,
}) => {
  const colors: Record<string, string> = {
    default: 'text-ocean-100',
    compliant: 'text-emerald-300',
    deficit: 'text-rose-300',
    warning: 'text-amber-300',
  };

  return (
    <Card className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ocean-400/60 to-transparent" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-ocean-400">{label}</p>
          <p className={`mt-3 text-3xl font-semibold tracking-tight ${colors[variant]}`}>
            {value}
            {unit && <span className="ml-1 text-sm font-normal text-ocean-400">{unit}</span>}
          </p>
        </div>
        {trend && <Badge variant={variant === 'default' ? 'info' : variant}>{trend}</Badge>}
      </div>
      {sublabel && <p className="mt-3 text-sm text-ocean-400">{sublabel}</p>}
    </Card>
  );
};

interface LoadingSkeletonProps {
  rows?: number;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({ rows = 5 }) => (
  <div className="space-y-3">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="shimmer h-12 rounded-xl border border-ocean-700/50" />
    ))}
  </div>
);

interface ErrorAlertProps {
  message: string;
  onDismiss?: () => void;
}

export const ErrorAlert: React.FC<ErrorAlertProps> = ({ message, onDismiss }) => (
  <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
    <AlertTriangle className="mt-0.5 h-4 w-4 text-rose-300" />
    <span className="flex-1 whitespace-pre-wrap">{message}</span>
    {onDismiss && (
      <button onClick={onDismiss} className="text-rose-300 transition hover:text-white" aria-label="Dismiss error">
        <X className="h-4 w-4" />
      </button>
    )}
  </div>
);

interface SuccessAlertProps {
  message: string;
}

export const SuccessAlert: React.FC<SuccessAlertProps> = ({ message }) => (
  <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
    <CheckCircle2 className="h-4 w-4 text-emerald-300" />
    <span>{message}</span>
  </div>
);

interface InfoAlertProps {
  title: string;
  description: string;
}

export const InfoAlert: React.FC<InfoAlertProps> = ({ title, description }) => (
  <div className="flex items-start gap-3 rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-sm text-cyan-100/90">
    <Info className="mt-0.5 h-4 w-4 text-cyan-300" />
    <div>
      <p className="font-semibold text-cyan-100">{title}</p>
      <p className="mt-1 text-cyan-100/70">{description}</p>
    </div>
  </div>
);

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.99]';
  const sizes = { sm: 'px-3 py-2 text-xs', md: 'px-4 py-2.5 text-sm', lg: 'px-5 py-3 text-sm' };
  const variants: Record<string, string> = {
    primary:
      'bg-gradient-to-r from-ocean-400 to-cyan-500 text-white shadow-[0_10px_30px_rgba(26,99,153,0.35)] hover:brightness-110',
    secondary:
      'border border-ocean-600 bg-ocean-800/90 text-ocean-100 hover:border-ocean-400 hover:bg-ocean-700/80',
    danger: 'border border-rose-500/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/15',
    ghost: 'text-ocean-300 hover:bg-ocean-800/80 hover:text-white',
  };
  return (
    <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

export const Select: React.FC<SelectProps> = ({ label, className = '', children, ...props }) => (
  <div className="flex flex-col gap-1.5">
    {label && <label className="text-[11px] uppercase tracking-[0.22em] text-ocean-400">{label}</label>}
    <select
      className={`rounded-xl border border-ocean-600 bg-ocean-800/80 px-3 py-2.5 text-sm text-ocean-100 outline-none transition focus:border-ocean-400 ${className}`}
      {...props}
    >
      {children}
    </select>
  </div>
);

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({ eyebrow, title, description, action }) => (
  <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
    <div>
      {eyebrow && <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300/80">{eyebrow}</p>}
      <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">{title}</h2>
      {description && <p className="mt-2 max-w-3xl text-sm text-ocean-400">{description}</p>}
    </div>
    {action}
  </div>
);

interface MetricRailProps {
  label: string;
  value: number;
  max: number;
  variant?: 'compliant' | 'deficit' | 'warning' | 'neutral';
}

export const MetricRail: React.FC<MetricRailProps> = ({ label, value, max, variant = 'neutral' }) => {
  const percentage = max === 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  const colors: Record<string, string> = {
    compliant: 'from-emerald-400 to-teal-300',
    deficit: 'from-rose-400 to-red-300',
    warning: 'from-amber-400 to-orange-300',
    neutral: 'from-ocean-300 to-cyan-300',
  };

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs text-ocean-400">
        <span>{label}</span>
        <span className="font-mono text-ocean-200">{value.toFixed(1)}%</span>
      </div>
      <div className="h-2 rounded-full bg-ocean-800">
        <div
          className={`h-2 rounded-full bg-gradient-to-r ${colors[variant]}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = <CircleDashed className="h-8 w-8 text-ocean-500" />,
  title,
  description,
}) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ocean-700 bg-ocean-900/50 px-6 py-12 text-center">
    {icon}
    <h3 className="mt-4 text-lg font-semibold text-white">{title}</h3>
    <p className="mt-2 max-w-md text-sm text-ocean-400">{description}</p>
  </div>
);

interface InsightRowProps {
  label: string;
  value: React.ReactNode;
  emphasis?: boolean;
}

export const InsightRow: React.FC<InsightRowProps> = ({ label, value, emphasis = false }) => (
  <div className="flex items-start justify-between gap-4 border-b border-ocean-800 py-2.5 last:border-b-0 last:pb-0">
    <span className="text-sm text-ocean-400">{label}</span>
    <span className={`text-right text-sm ${emphasis ? 'font-semibold text-white' : 'text-ocean-200'}`}>
      {value}
    </span>
  </div>
);

interface DecisionBannerProps {
  tone: 'good' | 'bad' | 'neutral';
  title: string;
  detail: string;
}

export const DecisionBanner: React.FC<DecisionBannerProps> = ({ tone, title, detail }) => {
  const palette = {
    good: 'border-emerald-500/25 bg-emerald-500/8 text-emerald-100',
    bad: 'border-rose-500/25 bg-rose-500/8 text-rose-100',
    neutral: 'border-ocean-600 bg-ocean-800/50 text-ocean-100',
  } as const;

  return (
    <div className={`rounded-2xl border p-4 ${palette[tone]}`}>
      <div className="flex items-start gap-3">
        {tone === 'good' ? <CheckCircle2 className="mt-0.5 h-4 w-4" /> : tone === 'bad' ? <AlertTriangle className="mt-0.5 h-4 w-4" /> : <Radar className="mt-0.5 h-4 w-4" />}
        <div>
          <p className="font-semibold">{title}</p>
          <p className="mt-1 text-sm opacity-80">{detail}</p>
        </div>
      </div>
    </div>
  );
};

export function formatCompactNumber(value: number, suffix = ''): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B${suffix}`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M${suffix}`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1)}K${suffix}`;
  return `${value.toFixed(abs >= 100 ? 0 : 2)}${suffix}`;
}

export function formatSigned(value: number, digits = 2): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(digits)}`;
}

export function formatPercent(value: number, digits = 1): string {
  return `${value > 0 ? '+' : ''}${value.toFixed(digits)}%`;
}

export const DividerArrow: React.FC = () => (
  <div className="inline-flex items-center gap-2 text-ocean-500">
    <span className="h-px w-10 bg-ocean-700" />
    <ArrowRight className="h-4 w-4" />
    <span className="h-px w-10 bg-ocean-700" />
  </div>
);
