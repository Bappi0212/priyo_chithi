import type { BrandIconProps } from "./whatsapp-icon";

export function MessengerIcon({ size = "1em", ...props }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path d="M12 0C5.24 0 0 4.952 0 11.64c0 3.499 1.434 6.521 3.769 8.61a.96.96 0 0 1 .323.683l.065 2.135a.96.96 0 0 0 1.347.85l2.381-1.053a.96.96 0 0 1 .641-.046A13 13 0 0 0 12 23.28c6.76 0 12-4.952 12-11.64S18.76 0 12 0Zm7.2 8.96-3.522 5.586a1.8 1.8 0 0 1-2.604.48l-2.802-2.1a.72.72 0 0 0-.867.003l-3.78 2.869c-.504.383-1.164-.221-.826-.756l3.522-5.587a1.8 1.8 0 0 1 2.604-.48l2.802 2.1a.72.72 0 0 0 .867-.002l3.78-2.869c.504-.383 1.164.221.826.756Z" />
    </svg>
  );
}
