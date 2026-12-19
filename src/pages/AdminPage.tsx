import { useState, useEffect, useMemo, type SubmitEvent } from "react";
import {
  Affix,
  ActionIcon,
  Button,
  Container,
  Paper,
  SimpleGrid,
  TextInput,
  Text,
  Box,
  LoadingOverlay,
  Stack,
  Group,
  Divider,
  Flex,
  Badge,
  Indicator,
} from "@mantine/core";
import {
  MagnifyingGlassIcon,
  LinkSimpleIcon,
  XIcon,
  SignOutIcon,
  ArrowUpIcon,
  ClockIcon,
  ArrowClockwiseIcon,
  PlusCircleIcon,
  ShoppingCartIcon,
} from "@phosphor-icons/react";
import dayjs from "dayjs";
import { FallbackImage } from "../components/FallbackImageProps";
import InventoryItemsCardModal from "../components/InventoryItemsCartModal";
import api from "../api/api";
import useDebounce from "../hooks/useDebounce";
import { authService } from "../services/authService";
import {
  isSlab,
  getLanguageColor,
  type InventoryItemGrouppedDto,
  type InventoryItemGrouppedDtoForCart,
} from "../models/InventoryItemGrouppedDto";
import { SESSION_STORAGE_KEYS } from "../constants/storageKeys";
import { finalFallbackImageUrl } from "../constants/system";
import "./AdminPage.scss";

interface QuickFilter {
  filterName: string;
  getPossibleValues: () => string[];
  isMatch: (c: InventoryItemGrouppedDto, selectedValues: string[]) => boolean;
}

interface QuickFilterSection {
  filterName: string;
  values: string[];
}

export default function AdminPage() {
  const defaultVisibleCardLength = 30;

  useEffect(() => {
    if (!authService.isActiveJwt()) {
      authService.logout();
    }
  }, []);

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearchQuery = useDebounce(searchQuery, 600);

  const [results, setResults] = useState<InventoryItemGrouppedDto[] | null>(() => {
    const saved = sessionStorage.getItem(SESSION_STORAGE_KEYS.SEARCH_RESULTS);
    if (!saved) {
      return null;
    }
    try {
      return JSON.parse(saved);
    } catch {
      return [];
    }
  });
  const [lastFetched, setLastFetched] = useState<string | null>(() => {
    return sessionStorage.getItem(SESSION_STORAGE_KEYS.LAST_FETCH_TIME);
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [showCart, setShowCart] = useState(false);
  const [cart, setCart] = useState<InventoryItemGrouppedDtoForCart[]>([]);

  const handleFetch = async (e: SubmitEvent<HTMLFormElement> | null) => {
    e?.preventDefault();

    setLoading(true);
    setError("");
    handleSearchClear();
    const now = new Date().toISOString();

    try {
      const response = await api.get<InventoryItemGrouppedDto[]>("/grouppedInventory");

      setResults(response.data);
      setLastFetched(now);

      sessionStorage.setItem(SESSION_STORAGE_KEYS.SEARCH_RESULTS, JSON.stringify(response.data));
      sessionStorage.setItem(SESSION_STORAGE_KEYS.LAST_FETCH_TIME, now);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setError(err.response?.data?.message || "Search failed. Please try again.");
      setResults([]);
      setLastFetched(now);
      sessionStorage.removeItem(SESSION_STORAGE_KEYS.SEARCH_RESULTS);
      sessionStorage.removeItem(SESSION_STORAGE_KEYS.LAST_FETCH_TIME);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = event.currentTarget;
    setSearchQuery(value);
  };

  const handleSearchClear = () => {
    if (
      (searchQuery !== undefined && searchQuery !== null && searchQuery !== "") ||
      (activateQuickFilter !== undefined && activateQuickFilter !== null && activateQuickFilter.length > 0)
    ) {
      setSearchQuery("");
      setActivateQuickFilter([]);
      setVisibleCount(defaultVisibleCardLength);
    }
  };

  const allQuickFilters: QuickFilter[] = [
    {
      filterName: "Language",
      getPossibleValues: () => [...new Set(results?.map((r) => r.language))],
      isMatch: (c: InventoryItemGrouppedDto, selectedValues: string[]) => selectedValues.includes(c.language),
    } as QuickFilter,
    {
      filterName: "Grader",
      getPossibleValues: () => [...new Set(results?.filter((r) => isSlab(r)).map((r) => r.slabGrader))],
      isMatch: (c: InventoryItemGrouppedDto, selectedValues: string[]) =>
        isSlab(c) && selectedValues.includes(c.slabGrader!),
    } as QuickFilter,
    {
      filterName: "Sealed",
      getPossibleValues: () => ["Sealed"],
      isMatch: (c: InventoryItemGrouppedDto, selectedValues: string[]) =>
        selectedValues !== null &&
        selectedValues !== undefined &&
        selectedValues.length > 0 &&
        selectedValues.some((v) => v == "Sealed") &&
        (c.isSealed ?? false),
    },
  ] as QuickFilter[];
  const [activateQuickFilter, setActivateQuickFilter] = useState<QuickFilterSection[]>([]);

  const toggleQuickFilter = (filterName: string, value: string) => {
    setActivateQuickFilter((current) => {
      const existingFilter = current.find((filter) => filter.filterName === filterName);

      // Filter doesn't exist: add it with the provided value
      if (!existingFilter) {
        return [...current, { filterName, values: [value] }];
      }

      // Value already exists: remove it
      if (existingFilter.values.includes(value)) {
        const updatedValues = existingFilter.values.filter((item) => item !== value);

        // Remove the entire filter if no values remain
        if (updatedValues.length === 0) {
          return current.filter((filter) => filter.filterName !== filterName);
        }

        return current.map((filter) =>
          filter.filterName === filterName ? { ...filter, values: updatedValues } : filter,
        );
      }

      // Value doesn't exist: add it
      return current.map((filter) =>
        filter.filterName === filterName ? { ...filter, values: [...filter.values, value] } : filter,
      );
    });
  };

  const buildAnyOrderRegex = (query: string): RegExp | null => {
    const words = query.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return null;

    const escapeRegex = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    // Creates "(?=.*word1)(?=.*word2)"
    const pattern = words.map((word) => `(?=.*${escapeRegex(word)})`).join("");

    return new RegExp(pattern, "is");
  };

  const filteredResults = useMemo(() => {
    const activeFilterNames =
      activateQuickFilter
        ?.map((f) => {
          return {
            filterIdx: allQuickFilters.findIndex((all) => all.filterName == f.filterName),
            selectedValues: f.values,
          };
        })
        .filter((f) => f.filterIdx !== -1) ?? [];

    const query = debouncedSearchQuery.trim().toLowerCase();
    const regex = buildAnyOrderRegex(query);
    return results?.filter((c) => {
      const isQuickFilterMatch = activeFilterNames.every((f) =>
        allQuickFilters[f.filterIdx].isMatch(c, f.selectedValues),
      );

      if (!isQuickFilterMatch) {
        return false;
      }

      const combinedFields = [c.name, c.number, c.language, c.slabGrader, c.slabGrade].filter(Boolean).join(" ");
      return regex?.test(combinedFields) ?? true;
    });
  }, [results, debouncedSearchQuery, activateQuickFilter]);

  const dollarFormatter = new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    trailingZeroDisplay: "stripIfInteger",
  });

  const [visibleCount, setVisibleCount] = useState(defaultVisibleCardLength);
  const visibleCards = filteredResults?.slice(0, visibleCount);

  const handleLogout = () => {
    authService.logout();
  };

  const handleScrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleAddToCard = (inventoryItem: InventoryItemGrouppedDto) => {
    const newItem: InventoryItemGrouppedDtoForCart = {
      id: crypto.randomUUID(),
      inventoryItem: inventoryItem,
    };
    setCart((prevCart) => [...prevCart, newItem]);
  };
  const cartHasItems = (): boolean => (cart ?? []).length > 0;

  return (
    <>
      {!(filteredResults && visibleCards && results) && (
        <Flex justify="center" align="center" mih="100vh">
          <LoadingOverlay visible={loading} />
          <form onSubmit={handleFetch}>
            <Button type="submit" disabled={loading} fullWidth variant="outline">
              Fetch Cards
            </Button>
          </form>
        </Flex>
      )}
      {filteredResults && visibleCards && results && (
        <Container size="lg" py="xl" w="100%" className="card-search-inventory-container">
          <Paper shadow="xl" radius="xl" p={{ base: "xs", md: "lg" }} withBorder bg="#F0F3F8">
            <LoadingOverlay visible={loading} />

            {/* Cart Modal */}
            <InventoryItemsCardModal
              opened={showCart}
              onClose={() => setShowCart(false)}
              title="Cart"
              cartItems={cart}
              onCartChange={setCart}
            />

            {/* Top right - sign out */}
            <Affix position={{ top: 15, right: 5 }} zIndex={100}>
              <ActionIcon variant="subtle" onClick={handleLogout} radius="xl">
                <SignOutIcon size={20} weight="bold" />
              </ActionIcon>
            </Affix>

            {/* Bottom right - scroll to top */}
            <Affix position={{ bottom: 15, right: 5 }} zIndex={100}>
              <ActionIcon variant="subtle" onClick={handleScrollToTop} radius="xl">
                <ArrowUpIcon size={20} weight="bold" />
              </ActionIcon>
            </Affix>

            {/* Main Panel */}
            <div>
              {lastFetched && (
                <Flex justify="end">
                  <Group>
                    <ClockIcon></ClockIcon>
                    <Text fw={600} fz={{ base: "xs", md: "md" }} className="last-update">
                      As of:
                    </Text>
                    <Text fz={{ base: "xs", md: "md" }} className="last-update">
                      {dayjs(lastFetched).format("MMM D/YY h:mm:ssa")}
                    </Text>
                  </Group>
                </Flex>
              )}

              {(error || (!loading && results.length === 0)) && (
                <>
                  {error && (
                    <Text fw={600} fz={{ base: "xs", md: "md" }} className="error">
                      {error}
                    </Text>
                  )}

                  {!loading && results.length === 0 && (
                    <Text fw={600} fz={{ base: "xs", md: "md" }} className="no-result">
                      No results found.
                    </Text>
                  )}
                  <Container mt="30">
                    <form onSubmit={handleFetch}>
                      <Button type="submit" disabled={loading} fullWidth variant="outline">
                        Fetch Cards
                      </Button>
                    </form>
                  </Container>
                </>
              )}

              {!loading && results.length > 0 && (
                <>
                  {/* Search Bar */}
                  <Flex align="center" justify="center">
                    <Group miw="100%">
                      <TextInput
                        placeholder="Search by card name"
                        size="sm"
                        radius="xl"
                        leftSection={<MagnifyingGlassIcon size={16} />}
                        value={searchQuery}
                        onChange={handleSearchChange}
                        rightSection={<XIcon size={16} onClick={handleSearchClear} style={{ cursor: "pointer" }} />}
                        flex="1"
                      />
                      <ActionIcon size="lg" radius="xl" variant="subtle" onClick={() => handleFetch(null)}>
                        <ArrowClockwiseIcon size={20} />
                      </ActionIcon>

                      <Indicator color="red" size={9} offset={6} position="top-end" disabled={!cartHasItems()}>
                        <ActionIcon size="lg" radius="xl" variant="subtle" onClick={() => setShowCart(true)}>
                          <ShoppingCartIcon size={20} />
                        </ActionIcon>
                      </Indicator>
                    </Group>
                  </Flex>
                  <Flex mt="sm" ml="sm">
                    <Group gap="xs">
                      {allQuickFilters.map((f) => {
                        return (
                          <Group gap="xs" key={f.filterName}>
                            {f.getPossibleValues().map((v) => {
                              return (
                                <Badge
                                  key={v}
                                  variant={
                                    activateQuickFilter
                                      .filter((af) => af.filterName === f.filterName)
                                      ?.at(0)
                                      ?.values.includes(v)
                                      ? "filled"
                                      : "outline"
                                  }
                                  size="xs"
                                  style={{ cursor: "pointer" }}
                                  onClick={() => toggleQuickFilter(f.filterName, v)}
                                >
                                  {v}
                                </Badge>
                              );
                            })}
                          </Group>
                        );
                      })}
                    </Group>
                  </Flex>

                  {/* Result */}
                  <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md" mt={50}>
                    {visibleCards.map((c) => {
                      return (
                        <Paper p="md" mt="xs" radius="xl" shadow="xs" className="card-inventory-item" key={c.id}>
                          {/* Left: Card image */}
                          <Box className="image">
                            <FallbackImage
                              key={c.id}
                              sources={[...(c.imageUrls ?? []), finalFallbackImageUrl]}
                              w={{ base: 50, md: 120 }}
                              h="auto"
                              loading="lazy"
                            />
                          </Box>

                          {/* Right: Card information */}
                          <Stack className="details" gap="md">
                            <Group display="flex" align="center" justify="center" className="title">
                              <Badge fz="xs" bg={getLanguageColor(c.language)}>
                                {c.language}
                              </Badge>
                              <Text fw={600} fz={{ base: "sm", md: "lg" }}>
                                {c.name} {c.number}
                              </Text>
                            </Group>

                            <Group className="sub-detail-group" gap={0}>
                              <Box>
                                <Text c="dimmed" fz={{ base: "xs", md: "md" }}>
                                  Avg Cost
                                </Text>
                                <Text fw={700} fz={{ base: 8, md: 32 }}>
                                  {dollarFormatter.format(c.averageCost)}
                                </Text>
                              </Box>

                              <Divider orientation="vertical" mx={{ base: "xs", md: "md", lg: "xl" }} />

                              <Box>
                                <Text c="dimmed" fz={{ base: "xs", md: "md" }}>
                                  Qty
                                </Text>
                                <Text fw={700} fz={{ base: 8, md: 32 }}>
                                  {c.totalQuantity}
                                </Text>
                              </Box>

                              {isSlab(c) && (
                                <>
                                  <Divider orientation="vertical" mx={{ base: "xs", md: "md", lg: "xl" }} />

                                  <Box>
                                    <Text c="dimmed" fz={{ base: "xs", md: "md" }}>
                                      {c.slabGrader}
                                    </Text>
                                    <Text fw={700} fz={{ base: 8, md: 32 }}>
                                      {c.slabGrade}
                                    </Text>
                                  </Box>
                                </>
                              )}
                            </Group>
                            {c.earliestBuyDate && (
                              <Group className="sub-detail-group" gap={0}>
                                <Text c="dimmed" fz={{ base: "xs", md: "md" }}>
                                  Earliest Buy &nbsp;
                                </Text>
                                <Text fz={{ base: "xs", md: "md" }}>{dayjs(c.earliestBuyDate).format("MMM D/YY")}</Text>
                              </Group>
                            )}

                            <Group w="100%" gap="xs" wrap="nowrap">
                              {c.collectrId && (
                                <Button
                                  onClick={() =>
                                    window.open(
                                      `https://app.getcollectr.com/explore/product/${c.collectrId}`,
                                      "_blank",
                                      "noopener,noreferrer",
                                    )
                                  }
                                  variant="light"
                                  radius="xl"
                                  leftSection={<LinkSimpleIcon size={20} />}
                                  styles={{
                                    root: {
                                      fontWeight: 700,
                                      flex: 3,
                                    },
                                  }}
                                >
                                  Collectr
                                </Button>
                              )}
                              <div style={{ flex: 1 }}>
                                <ActionIcon variant="subtle" size="lg" radius="xl" onClick={() => handleAddToCard(c)}>
                                  <PlusCircleIcon size={24} weight="bold" />
                                </ActionIcon>
                              </div>
                            </Group>
                          </Stack>
                        </Paper>
                      );
                    })}
                  </SimpleGrid>
                  <Flex className="load-more" align="center" justify="center">
                    <Group>
                      <Text c="dimmed" fz={{ base: "xs", md: "md" }}>
                        {Math.min(filteredResults.length, visibleCount)} of {filteredResults.length} shown
                      </Text>
                      {visibleCount < filteredResults.length && (
                        <Button
                          onClick={() => setVisibleCount((count) => count + defaultVisibleCardLength)}
                          variant="subtle"
                        >
                          Load More
                        </Button>
                      )}
                    </Group>
                  </Flex>
                </>
              )}
            </div>
          </Paper>
        </Container>
      )}
    </>
  );
}
