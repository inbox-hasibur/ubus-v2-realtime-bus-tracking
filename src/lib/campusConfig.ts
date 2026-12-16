/**
 * Centralized Campus & Organization Configuration
 * Makes UBUS V2 portable across universities and transit operators
 * while keeping IUBAT Dhaka pre-configured out of the box.
 */

export interface CampusConfig {
  id: string;
  brandName: string;
  campusName: string;
  campusShortName: string;
  cityLabel: string;
  corridorCenter: [number, number];
  campusGateCoords: [number, number];
  campusGateLabel: string;
  defaultStartStop: string;
  defaultDestination: string;
  helplineEmail: string;
  helplinePhone: string;
  overpassBbox: [number, number, number, number];
  featuredShuttles: {
    busNo: string;
    label: string;
    corridor: string;
  }[];
}

export const ACTIVE_CAMPUS: CampusConfig = {
  id: "iubat-dhaka",
  brandName: "UBus",
  campusName: "IUBAT University",
  campusShortName: "IUBAT",
  cityLabel: "Dhaka",
  corridorCenter: [23.8820, 90.3850],
  campusGateCoords: [23.8759, 90.3795],
  campusGateLabel: "IUBAT Campus (Main Gate)",
  defaultStartStop: "Cherag Ali Bus Stand (Tongi)",
  defaultDestination: "IUBAT Campus (Main Gate)",
  helplineEmail: "transport@iubat.edu",
  helplinePhone: "+880 183000400 • Ext: 204",
  overpassBbox: [23.83, 90.35, 23.95, 90.45],
  featuredShuttles: [
    { busNo: "Metro-S1", label: "Metro Rail Shuttle", corridor: "IUBAT ↔ Uttara North Metro" },
    { busNo: "College-S2", label: "College Gate Shuttle", corridor: "IUBAT ↔ Tongi College Gate" },
    { busNo: "Azampur-S3", label: "Azampur Shuttle", corridor: "IUBAT ↔ Azampur Uttara" },
  ],
};
