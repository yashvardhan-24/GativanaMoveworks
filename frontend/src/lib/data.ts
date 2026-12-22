import type { ServiceItem } from "./api";

export const FALLBACK_SERVICES: ServiceItem[] = [
  {
    id: "fallback-household",
    slug: "household",
    name: "Household shifting",
    short_label: "House Shifting",
    summary: "Local and intercity household moves across India.",
    description:
      "Packing, loading, domestic road transport and unloading for 1 RK through 4+ BHK homes within India.",
    enabled: true,
    sort_order: 1,
  },
  {
    id: "fallback-office",
    slug: "office",
    name: "Office relocation",
    short_label: "Office Shifting",
    summary: "Structured moves for offices, desks and equipment.",
    description:
      "Coordinated relocation planning for small offices and commercial workspaces on domestic road routes.",
    enabled: true,
    sort_order: 2,
  },
  {
    id: "fallback-bike",
    slug: "bike",
    name: "Bike transportation",
    short_label: "Bike Transport",
    summary: "Two-wheeler relocation on domestic road routes.",
    description:
      "Dedicated packing and road transport enquiries for motorcycles and scooters across Indian cities.",
    enabled: true,
    sort_order: 3,
  },
  {
    id: "fallback-car",
    slug: "car",
    name: "Car transport",
    short_label: "Car Transport",
    summary: "Hatchback, sedan and SUV carrier enquiries.",
    description:
      "Domestic road carrier enquiries for personal vehicles between Indian cities and states.",
    enabled: true,
    sort_order: 4,
  },
  {
    id: "fallback-warehouse",
    slug: "warehouse",
    name: "Warehouse storage",
    short_label: "Warehouse Storage",
    summary: "Short- and long-term storage between moves.",
    description:
      "Storage enquiries separated by duration and estimated volume before quotation.",
    enabled: true,
    sort_order: 5,
  },
  {
    id: "fallback-all-india-storage",
    slug: "all-india-storage",
    name: "All India storage",
    short_label: "All India Storage",
    summary: "Multi-city storage aligned with interstate moves.",
    description:
      "Storage planning for households and offices relocating across state lines within India.",
    enabled: true,
    sort_order: 6,
  },
];

export const PROCESS_STEPS = [
  {
    index: "01",
    title: "Request a quote",
    body: "Share your origin, destination, service type and preferred date to receive a reference ID.",
  },
  {
    index: "02",
    title: "Route & move review",
    body: "Staff review access details, packing scope and domestic route availability.",
  },
  {
    index: "03",
    title: "Receive a quote revision",
    body: "An approved estimate is issued only after staff review. Enquiries do not confirm a booking.",
  },
  {
    index: "04",
    title: "Prepare & pack",
    body: "Once agreed, belongings are sorted, labelled and packed for road transit.",
  },
  {
    index: "05",
    title: "Domestic road transport",
    body: "Intercity and local transport strictly across domestic road routes within India.",
  },
  {
    index: "06",
    title: "Arrival & feedback",
    body: "Unloading at destination followed by an optional moderated review with your permission.",
  },
];

export const CHECKLIST_ITEMS = [
  {
    id: "date",
    title: "Confirm your preferred move window",
    detail: "Share flexible dates when possible to improve route availability.",
  },
  {
    id: "essentials",
    title: "Sort and label day-one essentials",
    detail: "Keep documents, chargers, and medication in a separate personal bag.",
  },
  {
    id: "address",
    title: "Schedule address updates",
    detail: "Prepare banks, deliveries, and utility transfers ahead of moving day.",
  },
  {
    id: "access",
    title: "Check building access & lift rules",
    detail: "Note parking limits, gate passes, and floor access for your quote survey.",
  },
];

export const CITY_REGIONS: Record<string, string[]> = {
  "North, West & Central India": [
    "Kannauj", "Delhi", "Jaipur", "Lucknow", "Chandigarh", "Dehradun", "Jammu", "Srinagar",
    "Agra", "Amritsar", "Kanpur", "Varanasi", "Ahmedabad", "Surat", "Vadodara",
    "Mumbai", "Pune", "Nashik", "Indore", "Bhopal", "Nagpur", "Raipur",
  ],
  "South, East & North East India": [
    "Bengaluru", "Chennai", "Hyderabad", "Kochi", "Coimbatore", "Madurai", "Mysuru",
    "Thiruvananthapuram", "Kolkata", "Patna", "Ranchi", "Bhubaneswar", "Guwahati",
    "Shillong", "Imphal", "Aizawl", "Gangtok", "Itanagar", "Vijayawada",
    "Visakhapatnam", "Goa",
  ],
};

export const FAQS = [
  {
    q: "What moves are supported?",
    a: "Domestic road relocations across India. Only services confirmed and enabled by the business are shown for online enquiry.",
  },
  {
    q: "Does submitting the quote form confirm a booking or final price?",
    a: "No. Submitting generates a reference ID and places your enquiry in the staff review queue. Final pricing and availability are confirmed directly by staff.",
  },
  {
    q: "Do you offer international, ocean, or sea freight?",
    a: "No. Service is strictly limited to domestic road relocation inside India.",
  },
  {
    q: "How does saving a draft work?",
    a: "Draft saving is optional and stored only on this device for up to 14 days without phone numbers, emails, or photos. Shared devices can expose saved drafts, so use Clear draft when finished.",
  },
  {
    q: "How are enquiry photos handled?",
    a: "Photos are stored privately, restricted by file type and size, and held behind staff review and scan status checks. They are never published without explicit consent.",
  },
];

export const MOVE_SIZE_OPTIONS = [
  { value: "", label: "Select size / scope (optional)" },
  { value: "1-rk", label: "1 RK / Studio" },
  { value: "1-bhk", label: "1 BHK" },
  { value: "2-bhk", label: "2 BHK" },
  { value: "3-bhk", label: "3 BHK" },
  { value: "4-plus-bhk", label: "4+ BHK" },
  { value: "small-office", label: "Small office (up to 15 seats)" },
  { value: "medium-office", label: "Medium / large office" },
  { value: "two-wheeler", label: "Two-wheeler / bike" },
  { value: "car", label: "Car (hatchback / sedan / SUV)" },
  { value: "storage-short", label: "Short-term storage (< 3 months)" },
  { value: "storage-long", label: "Long-term storage (3+ months)" },
];
