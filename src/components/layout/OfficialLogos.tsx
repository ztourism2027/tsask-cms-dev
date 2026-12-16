export function OfficialLilyIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <path
        d="M22 3C24.5 9.5 27.5 14 27.5 20.5C27.5 24.5 25 28 22 29.5C19 28 16.5 24.5 16.5 20.5C16.5 14 19.5 9.5 22 3Z"
        fill="#D25B2A"
      />
      <path
        d="M11 10C15 13 18.5 17 18.5 22.5C18.5 25.5 16.5 28 13.5 28.5C9.5 27.5 7 23.5 7.5 18.5C8 14.5 9.5 11.5 11 10Z"
        fill="#FFE363"
      />
      <path
        d="M33 10C29 13 25.5 17 25.5 22.5C25.5 25.5 27.5 28 30.5 28.5C34.5 27.5 37 23.5 36.5 18.5C36 14.5 34.5 11.5 33 10Z"
        fill="#FFE363"
      />
      <path
        d="M22 27C22 27 20.5 34 15 39C18.5 39.5 21 38 22 35.5C23 38 25.5 39.5 29 39C23.5 34 22 27 22 27Z"
        fill="#00703C"
      />
    </svg>
  );
}

export function OfficialHeaderLogo({ className = 'h-11 w-auto' }: { className?: string }) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <OfficialLilyIcon className="h-9 w-9 shrink-0" />
      <div className="leading-none">
        <span className="block text-[10px] font-bold uppercase tracking-[0.22em] text-[#046A38] dark:text-[#41B6E6]">
          Tourism
        </span>
        <span className="block text-[17px] font-extrabold tracking-tight text-[#003457] dark:text-white">
          Saskatchewan
        </span>
      </div>
    </div>
  );
}

export const TourismSaskLogo = OfficialHeaderLogo;

export function OfficialFooterLogo({ className = 'h-12 w-auto' }: { className?: string }) {
  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <OfficialLilyIcon className="h-11 w-11 shrink-0" />
      <div className="leading-none">
        <span className="block text-[11px] font-bold uppercase tracking-[0.24em] text-[#046A38] dark:text-[#41B6E6]">
          Tourism
        </span>
        <span className="block text-xl font-extrabold tracking-tight text-[#003457] dark:text-white">
          Saskatchewan
        </span>
        <span className="mt-0.5 block text-[10px] font-medium tracking-wider text-slate-600 dark:text-slate-300">
          Explore the Unexpected
        </span>
      </div>
    </div>
  );
}
