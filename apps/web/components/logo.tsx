export function ClinicProLogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className="shrink-0"
    >
      <defs>
        <linearGradient id="clinicpro-heart-grad" x1="4" y1="6" x2="36" y2="35" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e66f0" />
          <stop offset="100%" stopColor="#3385fb" />
        </linearGradient>
      </defs>
      <path
        d="M20 35.5C20 35.5 5.5 26.8 5.5 15.6C5.5 10.6 9.4 6.8 14.1 6.8C16.9 6.8 19.3 8.2 20 10.2C20.7 8.2 23.1 6.8 25.9 6.8C30.6 6.8 34.5 10.6 34.5 15.6C34.5 26.8 20 35.5 20 35.5Z"
        fill="url(#clinicpro-heart-grad)"
      />
      <path
        d="M20 13.5V24.5M14.5 19H25.5"
        stroke="white"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="29.5" cy="12.5" r="2.2" fill="white" fillOpacity="0.9" />
    </svg>
  );
}

export function ClinicProLogo({
  size = 34,
  dark = false,
}: {
  size?: number;
  dark?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <ClinicProLogoMark size={size} />
      <span className="text-lg font-extrabold tracking-tight">
        <span className={dark ? 'text-white' : 'text-ink-900'}>Clinic</span>
        <span className={dark ? 'text-sky-200' : 'text-brand-600'}>Pro</span>
      </span>
    </span>
  );
}
