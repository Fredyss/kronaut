export function Logo({ className = 'size-8' }: { readonly className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={4}
      aria-hidden="true"
      className={`${className} shrink-0`}
    >
      <circle cx="24" cy="24" r="20" />
      <path d="M17 13v22M19 24 31 13M19 24l12 11" />
    </svg>
  );
}
