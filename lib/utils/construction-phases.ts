export const PHASE_TEMPLATES = [
  {
    name: "Pre-Construction",
    sequence: 1,
    tasks: [
      "Finalize architectural plans",
      "Submit permit applications",
      "Select and contract general contractor",
      "Finalize construction financing",
      "Establish project schedule",
    ],
  },
  {
    name: "Site Preparation",
    sequence: 2,
    tasks: [
      "Site clearing and grading",
      "Erosion control installation",
      "Temporary utilities setup",
      "Survey and stake layout",
    ],
  },
  {
    name: "Foundation",
    sequence: 3,
    tasks: [
      "Excavation",
      "Footings pour",
      "Foundation walls",
      "Waterproofing and drainage",
      "Backfill",
      "Foundation inspection",
    ],
  },
  {
    name: "Framing",
    sequence: 4,
    tasks: [
      "Floor system framing",
      "Wall framing",
      "Roof framing",
      "Sheathing",
      "Windows and exterior doors rough-in",
      "Framing inspection",
    ],
  },
  {
    name: "Rough MEP",
    sequence: 5,
    tasks: [
      "Rough plumbing",
      "Rough electrical",
      "HVAC ductwork and equipment rough-in",
      "Low-voltage rough-in (cable, data, security)",
      "Rough MEP inspections",
    ],
  },
  {
    name: "Insulation & Air Sealing",
    sequence: 6,
    tasks: [
      "Air sealing",
      "Wall insulation",
      "Attic insulation",
      "Insulation inspection",
    ],
  },
  {
    name: "Drywall",
    sequence: 7,
    tasks: [
      "Drywall hang",
      "Drywall tape and mud",
      "Texture / skim coat",
      "Prime coat",
    ],
  },
  {
    name: "Exterior Finishes",
    sequence: 8,
    tasks: [
      "Roofing",
      "Siding / cladding",
      "Exterior painting",
      "Garage doors",
      "Exterior trim and details",
    ],
  },
  {
    name: "Interior Finishes",
    sequence: 9,
    tasks: [
      "Interior doors and trim",
      "Hardwood / tile flooring",
      "Cabinetry installation",
      "Countertops",
      "Interior painting",
      "Stair railings and millwork",
    ],
  },
  {
    name: "Fixture & Appliance Install",
    sequence: 10,
    tasks: [
      "Plumbing fixtures",
      "Electrical fixtures and devices",
      "HVAC trim-out",
      "Appliances",
      "Hardware",
    ],
  },
  {
    name: "Landscaping & Site Work",
    sequence: 11,
    tasks: [
      "Driveway and walkways",
      "Grading and drainage",
      "Lawn / irrigation",
      "Landscaping planting",
      "Exterior lighting",
    ],
  },
  {
    name: "Punch List & Closeout",
    sequence: 12,
    tasks: [
      "Final inspections",
      "Certificate of occupancy",
      "Punch list completion",
      "Final cleaning",
      "Owner walkthrough",
      "Warranty documentation",
    ],
  },
];

export const BUDGET_CATEGORY_LABELS: Record<string, string> = {
  LABOR: "Labor",
  MATERIALS: "Materials",
  PERMITS: "Permits & Fees",
  DESIGN: "Design & Architecture",
  CONTINGENCY: "Contingency",
  FINANCING: "Financing Costs",
  LAND: "Land & Site",
  UTILITIES: "Utilities",
  OTHER: "Other",
};

export const PHASE_STATUS_LABELS: Record<string, string> = {
  NOT_STARTED: "Not Started",
  IN_PROGRESS: "In Progress",
  COMPLETE: "Complete",
  BLOCKED: "Blocked",
};

export const TASK_STATUS_LABELS: Record<string, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  DONE: "Done",
  BLOCKED: "Blocked",
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
