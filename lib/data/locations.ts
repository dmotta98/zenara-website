export type LocationId = "pocitos" | "carrasco";

export type Location = {
  id: LocationId;
  /** Neighborhood name, as in contactInfo.addressDisplay ("Pocitos · Carrasco"). */
  name: string;
  /** Days the location attends, as shown on /turnos. Hours live in Cal.com only. */
  daysLabel: string;
  /** JS `Date#getDay()` numbers (0 = Sunday … 6 = Saturday), sorted ascending. */
  weekdays: number[];
};

// Order matches the site-wide address line ("Pocitos · Carrasco") so the
// selector reads the same as the footer/contact page. Saturday is closed for
// now. Availability itself (hours, exceptions) is owned by each location's
// Cal.com schedule — see docs/05-booking-integration.md.
export const locations: Location[] = [
  { id: "pocitos", name: "Pocitos", daysLabel: "Martes, miércoles y jueves", weekdays: [2, 3, 4] },
  { id: "carrasco", name: "Carrasco", daysLabel: "Lunes, viernes y domingo", weekdays: [0, 1, 5] },
];
