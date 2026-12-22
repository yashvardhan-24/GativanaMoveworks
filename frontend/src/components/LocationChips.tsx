import Link from "next/link";
import { CITY_REGIONS } from "@/lib/data";
import { TiltCard } from "./TiltCard";

export function LocationChips() {
  return (
    <div className="grid-2">
      {Object.entries(CITY_REGIONS).map(([region, cities]) => (
        <TiltCard
          key={region}
          hoverTitle="Quick Route Prefill"
          hoverText="Click any city to jump to the quote form with that destination preselected."
          maxTilt={4}
        >
          <span className="eyebrow" style={{ marginBottom: 12 }}>
            {region}
          </span>
          <div className="chips">
            {cities.map((city) => (
              <Link
                key={city}
                href={`/quote?to=${encodeURIComponent(city)}`}
                className="chip"
                aria-label={`Request a quote to ${city}`}
              >
                {city}
              </Link>
            ))}
          </div>
        </TiltCard>
      ))}
    </div>
  );
}
