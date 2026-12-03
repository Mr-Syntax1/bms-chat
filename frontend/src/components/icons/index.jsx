const baseProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  viewBox: '0 0 24 24',
  'aria-hidden': 'true',
};

export function LockIcon({ className = 'w-5 h-5', ...rest }) {
  return (
    <svg className={className} {...baseProps} {...rest}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 118 0v3" />
      <path d="M12 14.5v2.5" />
    </svg>
  );
}

export function UsersIcon({ className = 'w-5 h-5', ...rest }) {
  return (
    <svg className={className} {...baseProps} {...rest}>
      <path d="M16.5 20v-1.5a4 4 0 00-4-4h-5a4 4 0 00-4 4V20" />
      <circle cx="10" cy="7.5" r="3.5" />
      <path d="M20.5 20v-1.5a4 4 0 00-3-3.87" />
      <path d="M15.5 4.13a3.5 3.5 0 010 6.74" />
    </svg>
  );
}

export function CopyIcon({ className = 'w-5 h-5', ...rest }) {
  return (
    <svg className={className} {...baseProps} {...rest}>
      <rect x="9" y="9" width="11" height="11" rx="2.5" />
      <path d="M6.5 15H5.5A1.5 1.5 0 014 13.5v-8A1.5 1.5 0 015.5 4h8A1.5 1.5 0 0115 5.5v1" />
    </svg>
  );
}

export function XCircleIcon({ className = 'w-5 h-5', ...rest }) {
  return (
    <svg className={className} {...baseProps} {...rest}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.5 9.5l5 5M14.5 9.5l-5 5" />
    </svg>
  );
}

export function RefreshIcon({ className = 'w-5 h-5', ...rest }) {
  return (
    <svg className={className} {...baseProps} {...rest}>
      <path d="M20 11a8 8 0 10-2.34 5.66" />
      <path d="M20 4.5V11h-6.5" />
    </svg>
  );
}

export function ClockIcon({ className = 'w-5 h-5', ...rest }) {
  return (
    <svg className={className} {...baseProps} {...rest}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

export function CheckCircleIcon({ className = 'w-5 h-5', ...rest }) {
  return (
    <svg className={className} {...baseProps} {...rest}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 12.2l2.4 2.4 4.6-4.8" />
    </svg>
  );
}

export function AlertTriangleIcon({ className = 'w-5 h-5', ...rest }) {
  return (
    <svg className={className} {...baseProps} {...rest}>
      <path d="M12 4.5l8.5 14.5H3.5L12 4.5z" />
      <path d="M12 10v4" />
      <path d="M12 16.6h.01" />
    </svg>
  );
}

export function HomeIcon({ className = 'w-5 h-5', ...rest }) {
  return (
    <svg className={className} {...baseProps} {...rest}>
      <path d="M4 10.5L12 4l8 6.5V19a1 1 0 01-1 1h-4.5v-5.5h-5V20H5a1 1 0 01-1-1v-8.5z" />
    </svg>
  );
}

export function MailIcon({ className = 'w-5 h-5', ...rest }) {
  return (
    <svg className={className} {...baseProps} {...rest}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
      <path d="M4.5 7.5l7.5 5 7.5-5" />
    </svg>
  );
}

export function ArrowRightIcon({ className = 'w-5 h-5', ...rest }) {
  return (
    <svg className={className} {...baseProps} {...rest}>
      <path d="M19 12H5" />
      <path d="M11 6l-6 6 6 6" />
    </svg>
  );
}

export function WifiOffIcon({ className = 'w-5 h-5', ...rest }) {
  return (
    <svg className={className} {...baseProps} {...rest}>
      <path d="M3 8.5a15 15 0 016.2-2.9M14.8 5.9A15 15 0 0121 8.5" />
      <path d="M6.5 12.3a10 10 0 013.2-1.1M14.5 11.3a10 10 0 013 1" />
      <path d="M10 15.8a5 5 0 014 0" />
      <path d="M12 19h.01" />
      <path d="M3 3l18 18" />
    </svg>
  );
}

export function CompassIcon({ className = 'w-5 h-5', ...rest }) {
  return (
    <svg className={className} {...baseProps} {...rest}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M15.4 8.6l-1.7 5.1-5.1 1.7 1.7-5.1 5.1-1.7z" />
    </svg>
  );
}
