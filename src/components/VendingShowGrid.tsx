import { ActionIcon, Button, Badge, Card, Flex, Group, Menu, SimpleGrid, Text } from "@mantine/core";
import { ClockIcon, DotsThreeIcon, LinkSimpleIcon, MapPinIcon } from "@phosphor-icons/react";
import dayjs from "dayjs";
import isBetween from "dayjs/plugin/isBetween";
import type { VendingScheduleEntry } from "../models/VendingScheduleEntry.ts";
import "./VendingShowGrid.scss";

dayjs.extend(isBetween);

interface VendingShowGridProps {
  shows: VendingScheduleEntry[];
}

export default function VendingShowGrid({ shows }: VendingShowGridProps) {
  const getGoogleMapLink = (show: VendingScheduleEntry) => {
    const googleMapPrefix = "https://www.google.com/maps/search";
    const venueName = show.excludeVenueNameFromGoogleMapLink ? "" : show.venueName;
    const url = `${googleMapPrefix}/${venueName} ${show.addressLine1} ${show.addressLine2}`;
    return encodeURI(url);
  };

  const today = dayjs();
  return (
    <SimpleGrid cols={{ base: 1, md: 3 }} spacing="lg" mt={50}>
      {shows.map((v) => {
        const isMultiDayShow = Array.isArray(v.date);

        const showStartDate = isMultiDayShow ? v.date[0] : (v.date as string);
        const showEndDate = isMultiDayShow ? v.date[v.date.length - 1] : (v.date as string);
        const showDateStart = dayjs(showStartDate);
        const showDateEnd = dayjs(showEndDate);
        const isCurrentShow = today.isBetween(showStartDate, showEndDate, "day", "[]");
        let dayDiff;
        if (isCurrentShow) {
          dayDiff = 0;
        } else {
          dayDiff = showDateStart.diff(dayjs(), "day");
          if (dayDiff >= 0) {
            dayDiff++; // if the show is in the future, add 1 day (if past show .diff call results in neg #, do not add 1)
          }
        }

        let dayDiffLabel = `${dayDiff} days left`;
        if (dayDiff === 0) {
          dayDiffLabel = "Now";
        }
        if (dayDiff === 1) {
          dayDiffLabel = "Tomorrow";
        }

        const isCurrentOrFutureShow = dayDiff >= 0;

        const showDateText = isMultiDayShow
          ? `${showDateStart.format("MMM D YYYY")} - ${showDateEnd.format("MMM D YYYY")}`
          : `${showDateStart.format("MMM D YYYY")}`;

        const showTimeDisplay = Array.isArray(v.showTime)
          ? (v.showTime as string[]).join(", ")
          : (v.showTime as string);

        return (
          <Card radius="md" key={showStartDate} className="vending-schedule-card">
            <Group justify="center" display="flex" align="center">
              <Badge className="badge" fz={{ base: "0.5rem", md: "0.6rem" }}>
                {showDateText}
              </Badge>
              {isCurrentOrFutureShow && (
                <Badge className="badge" fz={{ base: "0.5rem", md: "0.6rem" }}>
                  {dayDiffLabel}
                </Badge>
              )}
            </Group>
            <Card.Section className="body">
              <Text fz={{ base: "md", md: "xl" }} fw={600} mt="md">
                {v.name}
              </Text>
              <Text fz={{ base: "xs", md: "md" }} mt={5} className="text-with-icon">
                <ClockIcon className="icon" />
                {showTimeDisplay}
              </Text>
              <Text fz={{ base: "xs", md: "md" }} mt={20}>
                <Button variant="subtle" onClick={() => window.open(getGoogleMapLink(v), "_blank")}>
                  {v.venueName}
                </Button>
              </Text>
              <Text fz={{ base: "xs", md: "sm" }} c="dimmed" mt={10}>
                {v.addressLine1}
              </Text>
              <Text fz={{ base: "xs", md: "sm" }} c="dimmed">
                {v.addressLine2}
              </Text>
              {v.additionalDetail && (
                <Text fz={{ base: "xs", md: "sm" }} c="dimmed" mt={10}>
                  {v.additionalDetail}
                </Text>
              )}
            </Card.Section>
            {isCurrentOrFutureShow && (
              <Card.Section className="footer">
                <Group>
                  <Flex mr={12} mt={12} mb={5}>
                    <Menu withinPortal position="bottom-end" shadow="sm">
                      <Menu.Target>
                        <ActionIcon variant="subtle" color="gray">
                          <DotsThreeIcon weight="bold" />
                        </ActionIcon>
                      </Menu.Target>

                      <Menu.Dropdown>
                        <Menu.Item
                          leftSection={<MapPinIcon />}
                          onClick={() => window.open(getGoogleMapLink(v), "_blank")}
                        >
                          Google Maps
                        </Menu.Item>
                        {v.link && (
                          <Menu.Item leftSection={<LinkSimpleIcon />} onClick={() => window.open(v.link!, "_blank")}>
                            Event Info
                          </Menu.Item>
                        )}
                      </Menu.Dropdown>
                    </Menu>
                  </Flex>
                </Group>
              </Card.Section>
            )}
          </Card>
        );
      })}
    </SimpleGrid>
  );
}
