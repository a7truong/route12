export interface VendingScheduleEntry {
  name: string;
  date: string;
  showTime: string;
  venueName: string;
  excludeVenueNameFromGoogleMapLink: boolean | null | undefined;
  addressLine1: string;
  addressLine2: string;
  additionalDetail: string | null | undefined;
  link: string | null | undefined;
}
