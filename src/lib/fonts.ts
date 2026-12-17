import localFont from "next/font/local";

/**
 * Wordmark-only face. The site's headings stay on Space Grotesk (`font-display`);
 * Sora is loaded solely for the NOVUS lockup so the logo has its own voice
 * without repainting every heading.
 */
export const sora = localFont({
  src: "../fonts/Sora-Latin.woff2",
  weight: "700",
  display: "swap",
});
