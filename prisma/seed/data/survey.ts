// Default survey from Appendix A of the brief. Fictional content only.
import type { FieldType } from "../../../src/generated/prisma/client";
import type { CardMapping, SnapshotField } from "../../../src/types/survey";

export const SURVEY_ID = "seed-default-survey";

const slug = (label: string) =>
  label
    .toLowerCase()
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const opts = (...labels: string[]) =>
  labels.map((label, order) => ({ label, value: slug(label), order }));

type FieldInput = Partial<Omit<SnapshotField, "key" | "label" | "type" | "order">>;

const defs: Omit<SnapshotField, "order">[] = [];
const add = (key: string, label: string, type: FieldType, extra: FieldInput = {}) =>
  defs.push({
    key,
    label,
    type,
    helperText: null,
    placeholder: null,
    required: false,
    validation: null,
    allowOther: false,
    allowNa: false,
    options: [],
    ...extra,
  });
const req = { required: true };

const STATES: [string, string][] = [
  ["AL", "Alabama"],
  ["AK", "Alaska"],
  ["AZ", "Arizona"],
  ["AR", "Arkansas"],
  ["CA", "California"],
  ["CO", "Colorado"],
  ["CT", "Connecticut"],
  ["DE", "Delaware"],
  ["DC", "District of Columbia"],
  ["FL", "Florida"],
  ["GA", "Georgia"],
  ["HI", "Hawaii"],
  ["ID", "Idaho"],
  ["IL", "Illinois"],
  ["IN", "Indiana"],
  ["IA", "Iowa"],
  ["KS", "Kansas"],
  ["KY", "Kentucky"],
  ["LA", "Louisiana"],
  ["ME", "Maine"],
  ["MD", "Maryland"],
  ["MA", "Massachusetts"],
  ["MI", "Michigan"],
  ["MN", "Minnesota"],
  ["MS", "Mississippi"],
  ["MO", "Missouri"],
  ["MT", "Montana"],
  ["NE", "Nebraska"],
  ["NV", "Nevada"],
  ["NH", "New Hampshire"],
  ["NJ", "New Jersey"],
  ["NM", "New Mexico"],
  ["NY", "New York"],
  ["NC", "North Carolina"],
  ["ND", "North Dakota"],
  ["OH", "Ohio"],
  ["OK", "Oklahoma"],
  ["OR", "Oregon"],
  ["PA", "Pennsylvania"],
  ["RI", "Rhode Island"],
  ["SC", "South Carolina"],
  ["SD", "South Dakota"],
  ["TN", "Tennessee"],
  ["TX", "Texas"],
  ["UT", "Utah"],
  ["VT", "Vermont"],
  ["VA", "Virginia"],
  ["WA", "Washington"],
  ["WV", "West Virginia"],
  ["WI", "Wisconsin"],
  ["WY", "Wyoming"],
];

export const CATEGORY_NAMES = [
  "Urgent Care",
  "Primary Care",
  "Specialists",
  "Behavioral Health and Substance Use",
  "Aging and Senior Services",
];

// Section 1
add("sectionPractice", "Practice and Provider Information", "SECTION_HEADING");
add("practiceName", "Practice Name", "SHORT_TEXT", { ...req, validation: { maxLength: 150 } });
add("providerName", "Provider Name", "SHORT_TEXT", { ...req, validation: { maxLength: 150 } });
add("providerGender", "Provider Gender (for individual providers only)", "RADIO", {
  ...req,
  helperText: "Choose N/A for a facility or organization rather than an individual provider.",
  options: opts("Female", "Male", "Prefer not to say"),
  allowOther: true,
  allowNa: true,
});
add("category", "Practice/Provider Category (select all that apply)", "MULTI_SELECT", {
  ...req,
  options: opts(...CATEGORY_NAMES),
});
add("specialty", "Specialty (select all that apply)", "MULTI_SELECT", {
  options: opts(
    "Allergy and Immunology",
    "Cardiology (Heart)",
    "Dermatology (Skin)",
    "Endocrinology (Diabetes and Hormones)",
    "Gastroenterology (Digestive Health)",
    "General Surgery",
    "Hematology (Blood Disorders)",
    "Infectious Disease",
    "Nephrology (Kidneys)",
    "Neurology",
    "OB/GYN (Obstetrics and Gynecology)",
    "Oncology (Cancer)",
    "Ophthalmology (Eye Care)",
    "Orthopedics (Bones and Joints)",
    "Otolaryngology / ENT (Ear, Nose and Throat)",
    "Pain Management",
    "Physical Medicine and Rehabilitation",
    "Pulmonology (Lungs)",
    "Rheumatology",
    "Sleep Medicine",
    "Sports Medicine",
    "Urology",
  ),
  allowOther: true,
});
add("streetAddress", "Street Address", "SHORT_TEXT", {
  ...req,
  placeholder: "123 Main St, Suite 100",
});
add("city", "City", "SHORT_TEXT", req);
add("state", "State", "SELECT", {
  ...req,
  options: STATES.map(([value, label], order) => ({ label, value, order })),
});
add("zipCode", "ZIP Code", "SHORT_TEXT", {
  ...req,
  placeholder: "12345",
  validation: {
    pattern: "^\\d{5}(-\\d{4})?$",
    patternMessage: "Enter a 5-digit ZIP code, e.g. 21201 or 21201-1234.",
  },
});
add("phone", "Main Phone Number", "PHONE", {
  ...req,
  placeholder: "(555) 555-0100",
  validation: {
    pattern: "^\\(?\\d{3}\\)?[\\s.-]?\\d{3}[\\s.-]?\\d{4}$",
    patternMessage: "Enter a 10-digit phone number, e.g. (555) 555-0100.",
  },
});
add("website", "Website", "URL", { ...req, placeholder: "https://", allowNa: true });
add("hoursStartDay", "Office Hours Start Day", "DAY_OF_WEEK", req);
add("hoursEndDay", "Office Hours End Day", "DAY_OF_WEEK", req);
add("hoursStartTime", "Office Hours Start Time", "TIME", req);
add("hoursEndTime", "Office Hours End Time", "TIME", req);
add("timeZone", "Time Zone", "SELECT", {
  ...req,
  options: [
    ["America/New_York", "Eastern Time (ET)"],
    ["America/Chicago", "Central Time (CT)"],
    ["America/Denver", "Mountain Time (MT)"],
    ["America/Phoenix", "Mountain Time – Arizona (no DST)"],
    ["America/Los_Angeles", "Pacific Time (PT)"],
    ["America/Anchorage", "Alaska Time (AKT)"],
    ["Pacific/Honolulu", "Hawaii Time (HT)"],
  ].map(([value, label], order) => ({ label, value, order })),
});
add("ageRange", "Age/Age Range of Patients Served", "MULTI_SELECT", {
  ...req,
  options: opts(
    "Children Under 5",
    "Children 5+",
    "Adolescents",
    "Adults",
    "Older Adults",
    "All Ages",
  ),
  allowOther: true,
  allowNa: true,
});
add("image", "Image", "IMAGE", {
  helperText: "PNG, JPG or WEBP, up to 2 MB. A default image is used if you skip this.",
  validation: { accept: ["image/png", "image/jpeg", "image/webp"], maxBytes: 2_097_152 },
});

// Section 2
add("sectionAppointments", "New Patients and Appointments", "SECTION_HEADING");
add("acceptingNewPatients", "Are you currently accepting new patients?", "SELECT", {
  ...req,
  options: opts("Yes", "No", "Unsure"),
  allowOther: true,
});
add(
  "newPatientAvailability",
  "What is your typical availability for a new-patient appointment?",
  "SELECT",
  {
    ...req,
    options: opts("Same week", "1 to 2 weeks", "2 to 4 weeks", "More than 1 month"),
    allowNa: true,
  },
);
add(
  "sameDayAppointments",
  "Do you offer same-day appointments for established patients?",
  "SELECT",
  {
    ...req,
    options: opts("Yes", "No", "Sometimes"),
  },
);
add("onlineScheduling", "Do you offer online appointment scheduling?", "SELECT", {
  ...req,
  options: opts("Yes", "No"),
});
add("averageWait", "Average Waiting Time", "SELECT", {
  options: opts("Under 15 minutes", "15 to 30 minutes", "30 to 60 minutes", "Over 60 minutes"),
});

// Section 3
add("sectionInsurance", "Insurance", "SECTION_HEADING");
add("insurance", "Which insurance plans do you accept? Select all that apply.", "MULTI_SELECT", {
  ...req,
  options: opts(
    "Aetna",
    "Blue Cross Blue Shield",
    "CareFirst BlueCross BlueShield",
    "Cigna",
    "Humana",
    "Kaiser Permanente",
    "Medicare",
    "Medicaid",
    "UnitedHealthcare",
    "TRICARE",
  ),
  allowOther: true,
  allowNa: true,
});

// Section 4
add("sectionLanguages", "Languages", "SECTION_HEADING");
add(
  "languages",
  "Which languages are available to patients at your practice? Select all that apply.",
  "MULTI_SELECT",
  {
    ...req,
    options: opts("English", "Spanish", "Korean", "Chinese", "French"),
    allowOther: true,
    allowNa: true,
  },
);

// Section 5
add("sectionServices", "Services and Capabilities", "SECTION_HEADING");
add(
  "services",
  "Which services or capabilities are available through your practice? Select all that apply.",
  "MULTI_SELECT",
  {
    ...req,
    options: opts(
      "Women's Health",
      "Men's Health",
      "Chronic Disease Management",
      "X-ray on site",
      "Laboratory on site",
      "Geriatrics",
      "Pediatrics",
      "Adolescents",
      "Medicare Annual Wellness Visits",
      "Preventive Screenings",
      "Telehealth",
      "Care Coordination",
    ),
    allowOther: true,
    allowNa: true,
  },
);

// Section 6
add("sectionAdditional", "Additional Information", "SECTION_HEADING");
add(
  "additionalInfo",
  "Is there anything else about your practice, providers, or services that you would like us to know?",
  "LONG_TEXT",
  { ...req, validation: { maxWords: 250 }, allowNa: true },
);

// Section 7: item 28 (terms display text) is Survey.termsText, shown by the TERMS field.
add("sectionTerms", "Terms and Conditions", "SECTION_HEADING");
add("terms", "I acknowledge and agree to the terms and conditions above.", "TERMS", req);

export const surveyFields: SnapshotField[] = defs.map((f, order) => ({ ...f, order }));

export const cardMapping: CardMapping = {
  title: "practiceName",
  subtitle: "providerName",
  category: "category",
  description: ["specialty", "additionalInfo"],
  address: ["streetAddress", "city", "state", "zipCode"],
  phone: "phone",
  website: "website",
  hoursStartDay: "hoursStartDay",
  hoursEndDay: "hoursEndDay",
  hoursStartTime: "hoursStartTime",
  hoursEndTime: "hoursEndTime",
  timeZone: "timeZone",
  ageRange: "ageRange",
  waitTime: "averageWait",
  image: "image",
};

export const survey = {
  id: SURVEY_ID,
  title: "Practice and Provider Information",
  intro: [
    "We are building a directory of current information about local practices and the services they offer. Please ask each provider at your location to complete their own survey, so every listing stays accurate.",
    "Submission deadline: Friday, January 29, 2027.",
    "Questions? Contact Jordan Reyes, Directory Coordinator, at directory@example.org.",
  ].join("\n\n"),
  closingMessage:
    "Thank you! Your information has been submitted. Our team will review it, and once approved it will appear in the directory.",
  termsText: [
    "By submitting this form, you confirm that you are authorised to provide this information on behalf of the practice or provider listed.",
    "You confirm that the information is accurate to the best of your knowledge.",
    "The directory owner may review, verify, edit or exclude any information you submit.",
    "Submitting this form does not guarantee publication in the directory.",
  ].join(" "),
};
