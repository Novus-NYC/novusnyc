/** @type {import('next').NextConfig} */
const isProduction = process.env.NODE_ENV === "production";
const shouldUpgradeInsecureRequests = isProduction && process.env.VERCEL_ENV === "production";

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https:",
  "style-src 'self' 'unsafe-inline' https:",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
  "connect-src 'self' https: wss:",
  "frame-src 'self' https:",
  "object-src 'none'",
  ...(shouldUpgradeInsecureRequests ? ["upgrade-insecure-requests"] : []),
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  ...(isProduction
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
    : []),
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

const nextConfig = {
  poweredByHeader: false,
  // react-leaflet's MapContainer initializes Leaflet on its container div in
  // a way that doesn't survive React 18 Strict Mode's dev-only double-mount
  // ("Map container is already initialized"). Strict Mode has no effect on a
  // production build, so this only changes local dev behavior.
  reactStrictMode: false,
  images: {
    // businesses.showcase_image_url may point at a partner's own domain. Any
    // host used there MUST be listed, or next/image throws and the whole
    // /showcase route 500s. Prefer uploading partner logos to Supabase Storage
    // so this list does not have to grow with every new partner.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "thzvuxuqvjkifpxlmoqc.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "readyset1600.org",
      },
    ],
    // Serve WebP/AVIF where supported and cache optimized images on Vercel CDN.
    formats: ["image/avif", "image/webp"],
    qualities: [72, 75],
    // Uploaded Storage files carry a one-year max-age, which the optimizer
    // honors over this floor; the floor covers unversioned files in public/.
    minimumCacheTTL: 86400,
  },
  async headers() {
    return [
      // Security headers applied to every response.
      {
        source: "/:path*",
        headers: SECURITY_HEADERS,
      },
      ...(isProduction
        ? [{
          source: "/_next/static/:path*",
          headers: [
            { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
          ],
        }]
        : []),
      // Files in public/ are not content-hashed, so browsers get a week rather
      // than forever; without this Vercel sends max-age=0 and every visit
      // revalidates multi-megabyte background films before they play.
      {
        source: "/:file((?!_next/).+\\.(?:mp4|webp|avif|jpg|jpeg|png|svg))",
        headers: [
          { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" },
        ],
      },
      // Cache showcase images served through the local API route.
      {
        source: "/api/showcase-image/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800" },
        ],
      },
      // Cache the OG image (generated per-deploy, stable content).
      {
        source: "/api/og",
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600, s-maxage=86400" },
        ],
      },
    ];
  },
  async redirects() {
    // Non-canonical hosts. Each 301s path-for-path so deep links survive.
    //
    // www.novusnyc.org is the canonical host — Vercel already 301s the apex to
    // www, so listing www here would redirect it back to the apex and loop.
    const OLD_HOSTS = [
      "novus-nyc.vercel.app",
    ];
    return [
      // Retired portal routes (the assignment marketplace, then pods). Old
      // bookmarks and links in already-sent email still point here, and a 404
      // inside the portal reads as "my access broke". /members sends each role
      // to its own home page.
      { source: "/members/assignments",           destination: "/members",        permanent: true },
      { source: "/members/assignments/:path*",    destination: "/members",        permanent: true },
      { source: "/members/finance-assignments",   destination: "/members",        permanent: true },
      { source: "/members/pods",                  destination: "/members",        permanent: true },
      { source: "/members/pods/:path*",           destination: "/members",        permanent: true },
      { source: "/members/chicago/pods",          destination: "/members",        permanent: true },
      { source: "/members/chicago/pods/:path*",   destination: "/members",        permanent: true },
      { source: "/members/work/catalog",          destination: "/members/work",   permanent: true },
      { source: "/members/work/:id",              destination: "/members/work",   permanent: true },
      // Discovery was a separate page; it is now a view on the tracker.
      { source: "/members/projects/discovery",    destination: "/members/projects?view=leads", permanent: true },
      // Public-card settings now live inside each website's drawer.
      { source: "/members/projects/showcase",     destination: "/members/projects", permanent: true },
      // The retired self-booking portal is replaced by staff-scheduled
      // interviews. Old invite links should land on the current application
      // pathway instead of presenting a dead booking form.
      { source: "/book",                          destination: "/apply", permanent: true },
      { source: "/book/:path*",                   destination: "/apply", permanent: true },

      // Legacy paths. These were previously stub pages calling Next's
      // redirect(), which emits 307 Temporary — that tells Google to keep the
      // old URL indexed and withholds the consolidation. Handled here instead so
      // they are 308 Permanent, matching the domain-level redirects.
      // /partnerships was live only briefly before the page moved to /partners.
      {
        source: "/partnerships",
        destination: "/partners",
        permanent: true,
      },
      // The dashboard only restated the other pages; Tech Projects is the
      // landing page now.
      { source: "/members/overview", destination: "/members/projects", permanent: false },
      // The email section is one page now; Compose is gone.
      { source: "/members/email/templates",   destination: "/members/email", permanent: false },
      { source: "/members/email/automations", destination: "/members/email", permanent: false },
      // The business page was renamed to /services.
      { source: "/businesses", destination: "/services", permanent: true },
      {
        source: "/contact",
        destination: "/services",
        permanent: true,
      },
      {
        source: "/students",
        destination: "/join",
        permanent: true,
      },
      {
        source: "/business-guides",
        destination: "/services",
        permanent: true,
      },
      {
        source: "/guides",
        destination: "/services",
        permanent: true,
      },
      {
        source: "/reports",
        destination: "/showcase",
        permanent: true,
      },
      {
        source: "/impact",
        destination: "/about#impact",
        permanent: true,
      },
      // /updates (Progress Updates) was retired. Its content was social embeds,
      // most of which were deleted. Pointed at /showcase rather than left to 404
      // — the URL is indexed, and a 404 mid-migration discards its equity.
      {
        source: "/updates",
        destination: "/showcase",
        permanent: true,
      },
      {
        source: "/progress-updates",
        destination: "/showcase",
        permanent: true,
      },
      ...OLD_HOSTS.map((host) => ({
        source: "/:path*",
        has: [{ type: "host", value: host }],
        destination: `https://www.novusnyc.org/:path*`,
        permanent: true,
      })),
    ];
  },
};

export default nextConfig;
