import vendingSchedule from "../assets/vendingSchedule.json";
import dayjs from "dayjs";
import isSameOrAfter from "dayjs/plugin/isSameOrAfter";
import type { VendingScheduleEntry } from "../models/VendingScheduleEntry";

dayjs.extend(isSameOrAfter);

export default class VendingScheduleService {
  readonly today: dayjs.Dayjs;
  readonly shows: VendingScheduleEntry[];

  constructor() {
    this.shows = vendingSchedule as VendingScheduleEntry[];
    this.today = dayjs();
  }

  getUpcomingShows = (): VendingScheduleEntry[] => {
    const futureShows = vendingSchedule
      .filter((v) => {
        const isMultiDayShow = Array.isArray(v.date);

        // To determine if its a current or upcoming show, we have to use the end date of a multi-day show as the show is still going on
        const showDate = dayjs(isMultiDayShow ? v.date[v.date.length - 1] : (v.date as string));
        return showDate.isSameOrAfter(this.today, "day");
      })
      .sort((v1, v2) => {
        const date1 = Array.isArray(v1.date) ? v1.date[0] : (v1.date as string);
        const date2 = Array.isArray(v2.date) ? v2.date[0] : (v2.date as string);
        return date1.localeCompare(date2);
      }) as VendingScheduleEntry[]; // ascending order sort

    return futureShows;
  };

  getNextUpcomingShow = (): VendingScheduleEntry | null => {
    const upcomingShows = this.getUpcomingShows();

    if (upcomingShows.length <= 0) {
      return null;
    }

    return upcomingShows[0]; // upcoming shows are already sorted in ascending order
  };

  getPastShows = (): VendingScheduleEntry[] => {
    const pastShows = vendingSchedule
      .filter((v) => {
        const isMultiDayShow = Array.isArray(v.date);
        const showDate = dayjs(isMultiDayShow ? v.date[v.date.length - 1] : (v.date as string));
        return !showDate.isSameOrAfter(this.today, "day");
      })
      .sort((v1, v2) => {
        const date1 = Array.isArray(v1.date) ? v1.date[0] : (v1.date as string);
        const date2 = Array.isArray(v2.date) ? v2.date[0] : (v2.date as string);
        return date2.localeCompare(date1);
      }) as VendingScheduleEntry[]; // descending order sort

    return pastShows;
  };
}
