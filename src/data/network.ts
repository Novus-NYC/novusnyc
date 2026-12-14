export type MemberLocation = {
  name: string;
  state: string;
  lat: number;
  lng: number;
  type: "hub" | "developing" | "member" | "international";
  subtitle?: string;
  globeLabel?: string;
};

export const chapterColor = "#B699E8";
export const memberColor = "#F6B78D";

export function isChapterLocation(location: MemberLocation) {
  return location.type === "hub" || location.type === "developing";
}

export type MemberConnection = [from: string, to: string];

// The list shows U.S. member locations, with New York City first.
// International members appear on the globe only.
// Coordinates for the region entries sit at the region's centre rather than at
// its nearest point to New York. Long Island and New Jersey were within about
// 45 miles of the city pin, and at globe scale three glow sprites that close
// merge into one shape instead of reading as three places.
export const memberLocations: MemberLocation[] = [
  {
    name: "New York City",
    state: "NY",
    lat: 40.7128,
    lng: -74.006,
    type: "hub",
  },
  { name: "Austin", state: "TX", lat: 30.2672, lng: -97.7431, type: "member" },
  { name: "Baltimore", state: "MD", lat: 39.2904, lng: -76.6122, type: "member" },
  { name: "Boston", state: "MA", lat: 42.3601, lng: -71.0589, type: "developing" },
  { name: "California", state: "CA", lat: 36.7783, lng: -119.4179, type: "member", globeLabel: "California" },
  { name: "Chicago", state: "IL", lat: 41.8781, lng: -87.6298, type: "developing" },
  { name: "Florida", state: "FL", lat: 28.7986, lng: -81.2731, type: "member", globeLabel: "Florida" },
  { name: "Houston", state: "TX", lat: 29.7604, lng: -95.3698, type: "member" },
  { name: "Long Island", state: "NY", lat: 40.9, lng: -72.75, type: "member" },
  { name: "Michigan", state: "MI", lat: 42.31, lng: -83.46, type: "developing", globeLabel: "Michigan" },
  { name: "New Jersey", state: "NJ", lat: 40.0583, lng: -74.4057, type: "member", globeLabel: "New Jersey" },
  { name: "North Carolina", state: "NC", lat: 35.4088, lng: -80.5795, type: "member", globeLabel: "North Carolina" },
  { name: "Salt Lake City", state: "UT", lat: 40.7608, lng: -111.891, type: "member" },
  { name: "Virginia", state: "VA", lat: 39.0438, lng: -77.4874, type: "member", globeLabel: "Virginia" },

  // Globe only — see note above.
  { name: "Toronto", state: "Canada", lat: 43.6532, lng: -79.3832, type: "international", globeLabel: "Toronto, Canada" },
  { name: "Chennai", state: "India", lat: 13.0827, lng: 80.2707, type: "international", globeLabel: "Chennai, India" },
];

const hub = memberLocations.find((location) => location.type === "hub");

if (!hub) {
  throw new Error("The Novus network requires a hub location.");
}

export const memberConnections: MemberConnection[] = memberLocations
  .filter((location) => location.type === "member" || location.type === "developing")
  .map((location) => [hub.name, location.name] as MemberConnection);
