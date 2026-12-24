"use client";

import Squares from "@/components/reactBits/Squares";
import { apiGet } from "@/lib/api";
import { STORE_OPTIONS } from "@/lib/gameOptions";
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  Spinner,
  Stack,
  Text,
} from "@chakra-ui/react";
import { FiArrowLeft } from "react-icons/fi";
import { useEffect, useMemo, useState } from "react";

type Statistics = {
  year: number | null;
  summary: {
    completedGames: number;
    addedGames: number;
    completedToAddedRatio: number | null;
    totalEstimatedHours: number;
    averageEstimatedHours: number;
    backlogGames: number;
    playingGames: number;
    droppedGames: number;
    favoriteGames: number;
    droppedThisYear: number;
  };
  monthlyCompleted: {
    month: number;
    name: string;
    count: number;
    hours: number;
  }[];
  monthlyDropped: { month: number; name: string; count: number }[];
  monthlyAdded: { month: number; name: string; count: number }[];
  completionTimeline: {
    date: string;
    igdbId: number | null;
    title: string;
    store: string | null;
    estimatedHours: number | null;
    priority: string;
    status: "COMPLETED" | "DROPPED";
  }[];
  annualTimeline: {
    date: string;
    igdbId: number | null;
    title: string;
    store: string | null;
    estimatedHours: number | null;
    priority: string;
    status: "COMPLETED" | "DROPPED";
  }[];
  additionTimeline: {
    date: string;
    title: string;
    store: string | null;
  }[];
  byStore: { store: string; count: number }[];
  byStatus: { status: string; count: number }[];
  hours: { completedEstimated: number; droppedExcluded: boolean };
  filters: { store?: string };
};

type LibraryFilter = "ADDED" | "COMPLETED" | "DROPPED" | "FAVORITES";
type TimelineGame = Statistics["completionTimeline"][number];
type TrendChartPoint = {
  label: string;
  completedGames: number;
  droppedGames: number;
  closedGames: number;
  addedGames: number;
};

const TREND_SERIES = [
  { key: "completedGames", label: "Completed", color: "#4fd1c5" },
  { key: "droppedGames", label: "Dropped", color: "#fc8181" },
  { key: "addedGames", label: "Added", color: "#b794f4" },
  { key: "closedGames", label: "Completed + dropped", color: "#f6ad55" },
] as const;

function matchesLibraryFilter(
  game: TimelineGame,
  filter: LibraryFilter | null,
) {
  if (filter === "FAVORITES") {
    return game.status === "COMPLETED" && game.priority === "FAVORITE";
  }
  if (filter === "COMPLETED" || filter === "DROPPED") {
    return game.status === filter;
  }
  return true;
}

function StatCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail: string;
}) {
  return (
    <Box p={4} borderWidth="1px" borderRadius="lg" bg="blackAlpha.200">
      <Text fontSize="sm" opacity={0.7}>
        {label}
      </Text>
      <Text fontSize="3xl" fontWeight="bold" lineHeight="1.1" mt={2}>
        {value}
      </Text>
      <Text fontSize="xs" opacity={0.65} mt={2}>
        {detail}
      </Text>
    </Box>
  );
}

function TrendLineChart({
  points,
  selectedIndex,
  onSelect,
}: {
  points: TrendChartPoint[];
  selectedIndex: number | null;
  onSelect: (index: number) => void;
}) {
  const width = Math.max(800, points.length * 72);
  const height = 260;
  const plot = { left: 48, right: width - 20, top: 20, bottom: 205 };
  const maxValue = Math.max(
    ...points.flatMap((point) => [
      point.completedGames,
      point.droppedGames,
      point.closedGames,
      point.addedGames,
    ]),
    1,
  );
  const [hoveredPoint, setHoveredPoint] = useState<{
    index: number;
    seriesKey: (typeof TREND_SERIES)[number]["key"];
  } | null>(null);
  const x = (index: number) =>
    points.length === 1
      ? (plot.left + plot.right) / 2
      : plot.left + (index / (points.length - 1)) * (plot.right - plot.left);
  const y = (value: number) =>
    plot.bottom - (value / maxValue) * (plot.bottom - plot.top);

  return (
    <Box w="full" overflowX="auto">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label="Games completed, dropped, completed plus dropped, and added over time"
      >
        {selectedIndex !== null && points[selectedIndex] && (
          <rect
            x={x(selectedIndex) - 24}
            y={plot.top}
            width="48"
            height={plot.bottom - plot.top}
            fill="#ed8936"
            opacity="0.12"
          />
        )}
        {[0, 1, 2, 3, 4].map((step) => {
          const value = Math.round((maxValue * (4 - step)) / 4);
          const yPosition = plot.top + (step / 4) * (plot.bottom - plot.top);

          return (
            <g key={step}>
              <line
                x1={plot.left}
                x2={plot.right}
                y1={yPosition}
                y2={yPosition}
                stroke="white"
                opacity="0.15"
              />
              <text
                x={plot.left - 10}
                y={yPosition + 4}
                fill="rgba(255,255,255,0.6)"
                fontSize="11"
                textAnchor="end"
              >
                {value}
              </text>
            </g>
          );
        })}
        {TREND_SERIES.map((series) => {
          const coordinates = points
            .map((point, index) => {
              const value = point[series.key];
              return `${x(index)},${y(value)}`;
            })
            .join(" ");

          return (
            <g key={series.key}>
              {points.length > 1 && (
                <polyline
                  points={coordinates}
                  fill="none"
                  stroke={series.color}
                  strokeWidth="2.5"
                  strokeDasharray={
                    series.key === "closedGames" ? "6 4" : undefined
                  }
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {points.map((point, index) => {
                const value = point[series.key];
                const cx = x(index);
                const cy = y(value);
                const activate = () => onSelect(index);
                const handleKeyDown = (
                  event: React.KeyboardEvent<SVGElement>,
                ) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    activate();
                  }
                };
                const markerProps = {
                  role: "button" as const,
                  tabIndex: 0,
                  "aria-label": `${point.label}: ${value} ${series.label.toLowerCase()}`,
                  onClick: activate,
                  onKeyDown: handleKeyDown,
                  onMouseEnter: () =>
                    setHoveredPoint({ index, seriesKey: series.key }),
                  onMouseLeave: () => setHoveredPoint(null),
                  onFocus: () =>
                    setHoveredPoint({ index, seriesKey: series.key }),
                  onBlur: () => setHoveredPoint(null),
                  style: { cursor: "pointer" },
                };

                return (
                  <g key={`${series.key}-${point.label}`}>
                    {selectedIndex === index && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r="9"
                        fill="none"
                        stroke="#ed8936"
                        strokeWidth="2"
                        pointerEvents="none"
                      />
                    )}
                    {series.key === "completedGames" ? (
                      <circle
                        {...markerProps}
                        cx={cx}
                        cy={cy}
                        r="5"
                        fill={series.color}
                        stroke="#1a202c"
                        strokeWidth="1.5"
                      >
                        <title>{`${point.label}: ${value} ${series.label.toLowerCase()}`}</title>
                      </circle>
                    ) : series.key === "droppedGames" ? (
                      <rect
                        {...markerProps}
                        x={cx - 4}
                        y={cy - 4}
                        width="8"
                        height="8"
                        fill={series.color}
                        stroke="#1a202c"
                        strokeWidth="1.5"
                        transform={`rotate(45 ${cx} ${cy})`}
                      >
                        <title>{`${point.label}: ${value} ${series.label.toLowerCase()}`}</title>
                      </rect>
                    ) : series.key === "addedGames" ? (
                      <polygon
                        {...markerProps}
                        points={`${cx},${cy - 5} ${cx + 5},${cy + 4} ${cx - 5},${cy + 4}`}
                        fill={series.color}
                        stroke="#1a202c"
                        strokeWidth="1.5"
                      >
                        <title>{`${point.label}: ${value} ${series.label.toLowerCase()}`}</title>
                      </polygon>
                    ) : (
                      <circle
                        {...markerProps}
                        cx={cx}
                        cy={cy}
                        r="6"
                        fill="#1a202c"
                        stroke={series.color}
                        strokeWidth="2.5"
                      >
                        <title>{`${point.label}: ${value} ${series.label.toLowerCase()}`}</title>
                      </circle>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
        {hoveredPoint && points[hoveredPoint.index] && (
          <g pointerEvents="none">
            {(() => {
              const point = points[hoveredPoint.index];
              const pointY = y(point[hoveredPoint.seriesKey]);
              const tooltipWidth = 160;
              const tooltipHeight = 96;
              const tooltipX = Math.max(
                4,
                Math.min(x(hoveredPoint.index) + 12, width - tooltipWidth - 4),
              );
              const tooltipY = Math.max(
                4,
                Math.min(
                  pointY - tooltipHeight - 10,
                  plot.bottom - tooltipHeight - 4,
                ),
              );

              return (
                <>
                  <rect
                    x={tooltipX}
                    y={tooltipY}
                    width={tooltipWidth}
                    height={tooltipHeight}
                    rx="6"
                    fill="#1a202c"
                    stroke="#718096"
                  />
                  <text
                    x={tooltipX + 10}
                    y={tooltipY + 18}
                    fill="white"
                    fontSize="12"
                    fontWeight="bold"
                  >
                    {point.label}
                  </text>
                  {TREND_SERIES.map((series, index) => (
                    <text
                      key={series.key}
                      x={tooltipX + 10}
                      y={tooltipY + 37 + index * 14}
                      fill={series.color}
                      fontSize="11"
                    >
                      {series.label}: {point[series.key]}
                    </text>
                  ))}
                </>
              );
            })()}
          </g>
        )}
        {points.map((point, index) => (
          <text
            key={`label-${point.label}`}
            x={x(index)}
            y={plot.bottom + 27}
            fill="rgba(255,255,255,0.7)"
            fontSize="11"
            textAnchor="middle"
          >
            {point.label}
          </text>
        ))}
      </svg>
    </Box>
  );
}

export default function StatisticsPage() {
  const [year, setYear] = useState<number | null>(new Date().getFullYear());
  const [stats, setStats] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [selectedStore, setSelectedStore] = useState<string | null>(null);
  const [selectedLibraryFilter, setSelectedLibraryFilter] =
    useState<LibraryFilter | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      year: year === null ? "all" : String(year),
    });

    apiGet<Statistics>(`/stats?${params.toString()}`)
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setStats(null);
          setError(
            reason instanceof Error
              ? reason.message
              : "Failed to load statistics",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [year]);

  const periodGames = useMemo(
    () =>
      stats?.completionTimeline.filter(
        (game) =>
          matchesLibraryFilter(game, selectedLibraryFilter) &&
          (selectedMonth === null ||
            new Date(game.date).getUTCMonth() === selectedMonth),
      ) ?? [],
    [selectedLibraryFilter, selectedMonth, stats],
  );

  const selectedTimeline = useMemo(
    () =>
      periodGames.filter(
        (game) =>
          selectedStore === null ||
          (game.store?.trim() || "No store") === selectedStore,
      ),
    [periodGames, selectedStore],
  );

  const periodAdditions = useMemo(
    () =>
      (stats?.additionTimeline ?? []).filter((game) => {
        const date = new Date(game.date);
        return (
          (year === null || date.getUTCFullYear() === year) &&
          (selectedMonth === null || date.getUTCMonth() === selectedMonth) &&
          (selectedStore === null ||
            (game.store?.trim() || "No store") === selectedStore)
        );
      }),
    [selectedMonth, selectedStore, stats, year],
  );

  const selectedAdditions = useMemo(
    () =>
      [...periodAdditions].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      ),
    [periodAdditions],
  );

  const periodCompletedCount = useMemo(
    () =>
      (stats?.completionTimeline ?? []).filter(
        (game) =>
          game.status === "COMPLETED" &&
          (selectedMonth === null ||
            new Date(game.date).getUTCMonth() === selectedMonth) &&
          (selectedStore === null ||
            (game.store?.trim() || "No store") === selectedStore),
      ).length,
    [selectedMonth, selectedStore, stats],
  );

  const periodCompletionRatio =
    selectedMonth === null && selectedStore === null
      ? (stats?.summary.completedToAddedRatio ?? null)
      : periodAdditions.length > 0
        ? periodCompletedCount / periodAdditions.length
        : null;

  const periodSummary = useMemo(() => {
    const completedGames = selectedTimeline.filter(
      (game) => game.status === "COMPLETED",
    );
    const totalEstimatedHours = completedGames.reduce(
      (total, game) => total + (game.estimatedHours ?? 0),
      0,
    );

    return {
      completedGames: completedGames.length,
      droppedGames: selectedTimeline.filter((game) => game.status === "DROPPED")
        .length,
      totalEstimatedHours,
      averageEstimatedHours:
        completedGames.length > 0
          ? Number((totalEstimatedHours / completedGames.length).toFixed(1))
          : 0,
    };
  }, [selectedTimeline]);

  const periodByStore = useMemo(() => {
    const counts: Record<
      string,
      { completedGames: number; droppedGames: number }
    > = Object.fromEntries(
      STORE_OPTIONS.map((store) => [
        store,
        { completedGames: 0, droppedGames: 0 },
      ]),
    );

    for (const game of periodGames) {
      const store = game.store?.trim() || "No store";
      counts[store] ??= { completedGames: 0, droppedGames: 0 };
      if (game.status === "COMPLETED") counts[store].completedGames += 1;
      if (game.status === "DROPPED") counts[store].droppedGames += 1;
    }

    const knownStores = new Set<string>(STORE_OPTIONS);
    const additionalStores = Object.keys(counts)
      .filter((store) => !knownStores.has(store))
      .sort((a, b) => a.localeCompare(b));

    return [...STORE_OPTIONS, ...additionalStores].map((store) => ({
      store,
      ...counts[store],
    }));
  }, [periodGames]);

  const annualSummary = useMemo(() => {
    const years = new Map<
      number,
      {
        year: number;
        completedGames: number;
        addedGames: number;
        droppedGames: number;
      }
    >();

    for (const game of stats?.additionTimeline ?? []) {
      if (
        selectedStore !== null &&
        (game.store?.trim() || "No store") !== selectedStore
      ) {
        continue;
      }

      const gameYear = new Date(game.date).getUTCFullYear();
      const totals = years.get(gameYear) ?? {
        year: gameYear,
        completedGames: 0,
        addedGames: 0,
        droppedGames: 0,
      };
      totals.addedGames += 1;
      years.set(gameYear, totals);
    }

    for (const game of stats?.annualTimeline ?? []) {
      if (!matchesLibraryFilter(game, selectedLibraryFilter)) continue;
      if (
        selectedStore !== null &&
        (game.store?.trim() || "No store") !== selectedStore
      ) {
        continue;
      }

      const gameYear = new Date(game.date).getUTCFullYear();
      const totals = years.get(gameYear) ?? {
        year: gameYear,
        completedGames: 0,
        addedGames: 0,
        droppedGames: 0,
      };
      if (game.status === "COMPLETED") totals.completedGames += 1;
      if (game.status === "DROPPED") totals.droppedGames += 1;
      years.set(gameYear, totals);
    }

    return [...years.values()].sort((a, b) => a.year - b.year);
  }, [selectedLibraryFilter, selectedStore, stats]);

  const monthlySummary = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, index) => ({
      name: stats?.monthlyCompleted[index]?.name ?? String(index + 1),
      completedGames: 0,
      addedGames: 0,
      droppedGames: 0,
    }));

    for (const game of stats?.additionTimeline ?? []) {
      const date = new Date(game.date);
      if (
        (year !== null && date.getUTCFullYear() !== year) ||
        (selectedStore !== null &&
          (game.store?.trim() || "No store") !== selectedStore)
      ) {
        continue;
      }

      months[date.getUTCMonth()].addedGames += 1;
    }

    for (const game of stats?.completionTimeline ?? []) {
      if (!matchesLibraryFilter(game, selectedLibraryFilter)) continue;
      if (
        selectedStore !== null &&
        (game.store?.trim() || "No store") !== selectedStore
      ) {
        continue;
      }

      const month = months[new Date(game.date).getUTCMonth()];
      if (game.status === "COMPLETED") month.completedGames += 1;
      if (game.status === "DROPPED") month.droppedGames += 1;
    }

    return months;
  }, [selectedLibraryFilter, selectedStore, stats, year]);

  const periodLabel =
    year === null
      ? "all time"
      : selectedMonth === null
        ? String(year)
        : `${stats?.monthlyCompleted[selectedMonth]?.name ?? selectedMonth + 1} ${year}`;

  return (
    <Box minH="100vh" position="relative" overflow="hidden">
      <Box position="fixed" inset={0} zIndex={0} pointerEvents="none">
        <Squares
          speed={0.5}
          squareSize={40}
          direction="diagonal"
          borderColor="#271E37"
          hoverFillColor="#222222"
        />
      </Box>

      <Box
        position="relative"
        zIndex={1}
        p={{ base: 4, md: 6 }}
        maxW="1400px"
        mx="auto"
      >
        <Flex
          justify="space-between"
          align={{ base: "start", md: "center" }}
          gap={4}
          wrap="wrap"
        >
          <HStack gap={3}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.history.back()}
              aria-label="Volver a la página principal"
              title="Volver a la página principal"
            >
              <FiArrowLeft aria-hidden="true" />
            </Button>
            <Box>
              <Text fontSize="sm" opacity={0.65} mb={1}>
                Backlog overview
              </Text>
              <Heading size={{ base: "lg", md: "xl" }}>Statistics</Heading>
            </Box>
          </HStack>
          <HStack wrap="wrap" justify="end">
            <Button
              variant="outline"
              size="sm"
              disabled={year === null}
              onClick={() => {
                setSelectedMonth(null);
                setYear((value) => (value ?? new Date().getFullYear()) - 1);
              }}
              aria-label="Previous year"
            >
              ←
            </Button>
            <Text fontWeight="bold" minW="14" textAlign="center">
              {year ?? "All years"}
            </Text>
            <Button
              variant="outline"
              size="sm"
              disabled={year === null}
              onClick={() => {
                setSelectedMonth(null);
                setYear((value) => (value ?? new Date().getFullYear()) + 1);
              }}
              aria-label="Next year"
            >
              →
            </Button>
            <Button
              variant={year === null ? "solid" : "outline"}
              size="sm"
              onClick={() => {
                setSelectedMonth(null);
                setYear(null);
              }}
              aria-pressed={year === null}
            >
              All years
            </Button>
          </HStack>
        </Flex>

        {loading && (
          <HStack mt={10} justify="center">
            <Spinner />
            <Text>Loading statistics...</Text>
          </HStack>
        )}

        {error && !loading && (
          <Box mt={6} p={4} borderWidth="1px" borderRadius="lg">
            <Text fontWeight="bold">Could not load statistics</Text>
            <Text mt={1} opacity={0.75}>
              {error}
            </Text>
          </Box>
        )}

        {stats && !loading && (
          <Stack gap={5} mt={6}>
            <Grid
              templateColumns={{
                base: "1fr 1fr",
                md: "repeat(3, 1fr)",
                xl: "repeat(5, 1fr)",
              }}
              gap={3}
            >
              <StatCard
                label="Completed / Dropped / Total"
                value={`${periodSummary.completedGames} / ${periodSummary.droppedGames} / ${periodSummary.completedGames + periodSummary.droppedGames}`}
                detail={`games closed in ${periodLabel}`}
              />
              <StatCard
                label="Estimated hours"
                value={`${periodSummary.totalEstimatedHours}h`}
                detail={`completed games in ${periodLabel}`}
              />
              <StatCard
                label="Average length"
                value={`${periodSummary.averageEstimatedHours}h`}
                detail={`per completed game in ${periodLabel}`}
              />
              <StatCard
                label="Still in backlog"
                value={stats.summary.backlogGames}
                detail={`${stats.summary.playingGames} currently playing`}
              />
              <StatCard
                label="Games added"
                value={periodAdditions.length}
                detail={`added to your library in ${periodLabel}`}
              />
            </Grid>

            <Grid
              templateColumns={{ base: "1fr", lg: "2fr 1fr" }}
              gap={5}
              alignItems="start"
            >
              <Box p={4} borderWidth="1px" borderRadius="lg">
                <Flex justify="space-between" align="center" mb={5}>
                  <Box>
                    <Heading size="sm">Playthrough year</Heading>
                    <Text fontSize="sm" opacity={0.65}>
                      {year === null
                        ? selectedStore
                          ? `${selectedStore} games completed or dropped by year`
                          : "Games completed or dropped by year"
                        : selectedStore
                          ? `${selectedStore} games completed or dropped month by month`
                          : "Games completed or dropped month by month"}
                    </Text>
                  </Box>
                </Flex>
                <HStack gap={4} mb={3} fontSize="xs" opacity={0.75} wrap="wrap">
                  {TREND_SERIES.map((series) => (
                    <HStack key={series.key} gap={1}>
                      {series.key === "closedGames" ? (
                        <Box
                          w="12px"
                          borderTop={`2px dashed ${series.color}`}
                        />
                      ) : (
                        <Box
                          w="8px"
                          h="8px"
                          borderRadius="full"
                          bg={series.color}
                        />
                      )}
                      <Text>{series.label}</Text>
                    </HStack>
                  ))}
                </HStack>
                {year === null && annualSummary.length === 0 ? (
                  <Text opacity={0.65}>
                    No games with added or completion dates.
                  </Text>
                ) : (
                  <TrendLineChart
                    points={
                      year === null
                        ? annualSummary.map((item) => ({
                            label: String(item.year),
                            completedGames: item.completedGames,
                            droppedGames: item.droppedGames,
                            closedGames:
                              item.completedGames + item.droppedGames,
                            addedGames: item.addedGames,
                          }))
                        : monthlySummary.map((item) => ({
                            label: item.name.slice(0, 3),
                            completedGames: item.completedGames,
                            droppedGames: item.droppedGames,
                            closedGames:
                              item.completedGames + item.droppedGames,
                            addedGames: item.addedGames,
                          }))
                    }
                    selectedIndex={year === null ? null : selectedMonth}
                    onSelect={(index) => {
                      if (year === null) {
                        setSelectedMonth(null);
                        setYear(annualSummary[index].year);
                      } else {
                        setSelectedMonth((current) =>
                          current === index ? null : index,
                        );
                      }
                    }}
                  />
                )}
              </Box>

              <Box p={4} borderWidth="1px" borderRadius="lg" h={"full"}>
                <Heading size="sm">Platform</Heading>
                <Text fontSize="sm" opacity={0.65} mb={4}>
                  Completed / dropped in {periodLabel}
                </Text>
                <Stack
                  gap={3}
                  maxH="280px"
                  overflowY="auto"
                  pr={2}
                  css={{
                    scrollbarWidth: "thin",
                    scrollbarColor: "rgba(255, 255, 255, 0.22) transparent",
                    "&::-webkit-scrollbar": { width: "5px" },
                    "&::-webkit-scrollbar-track": { background: "transparent" },
                    "&::-webkit-scrollbar-thumb": {
                      background: "rgba(255, 255, 255, 0.22)",
                      borderRadius: "full",
                    },
                    "&::-webkit-scrollbar-thumb:hover": {
                      background: "rgba(255, 255, 255, 0.38)",
                    },
                  }}
                >
                  {periodByStore.map((store) => {
                    const totalGames =
                      store.completedGames + store.droppedGames;
                    const completedWidth =
                      totalGames > 0
                        ? `${(store.completedGames / totalGames) * 100}%`
                        : "0%";
                    const droppedWidth =
                      totalGames > 0
                        ? `${(store.droppedGames / totalGames) * 100}%`
                        : "0%";

                    return (
                      <Box
                        key={store.store}
                        role="button"
                        tabIndex={0}
                        aria-pressed={selectedStore === store.store}
                        aria-label={`${selectedStore === store.store ? "Show all stores" : "Filter by"} ${store.store}`}
                        cursor="pointer"
                        p={2}
                        borderWidth="1px"
                        borderRadius="md"
                        borderColor={
                          selectedStore === store.store
                            ? "orange.300"
                            : "transparent"
                        }
                        bg={
                          selectedStore === store.store
                            ? "whiteAlpha.100"
                            : "transparent"
                        }
                        onClick={() =>
                          setSelectedStore((current) =>
                            current === store.store ? null : store.store,
                          )
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setSelectedStore((current) =>
                              current === store.store ? null : store.store,
                            );
                          }
                        }}
                      >
                        <Flex justify="space-between" fontSize="sm">
                          <Text>{store.store}</Text>
                          <Text fontWeight="bold">
                            {store.completedGames} / {store.droppedGames}
                          </Text>
                        </Flex>
                        <Box
                          mt={1}
                          h="6px"
                          bg="whiteAlpha.200"
                          borderRadius="full"
                          overflow="hidden"
                        >
                          <Flex
                            h="full"
                            w={`${(totalGames / Math.max(...periodByStore.map((item) => item.completedGames + item.droppedGames), 1)) * 100}%`}
                          >
                            <Box h="full" bg="orange.300" w={completedWidth} />
                            <Box h="full" bg="red.300" w={droppedWidth} />
                          </Flex>
                        </Box>
                      </Box>
                    );
                  })}
                </Stack>
              </Box>
            </Grid>

            <Grid templateColumns={{ base: "1fr", md: "1fr 1fr" }} gap={5}>
              <Box p={4} borderWidth="1px" borderRadius="lg">
                <Flex justify="space-between" align="start" gap={3} mb={4}>
                  <Box>
                    <Heading size="sm">
                      {selectedLibraryFilter === "ADDED"
                        ? "Added games"
                        : "Completion timeline"}
                    </Heading>
                    <Text fontSize="sm" opacity={0.65}>
                      {selectedLibraryFilter === "ADDED"
                        ? `Games added in ${periodLabel}`
                        : `Games closed in ${periodLabel}`}
                    </Text>
                  </Box>
                  {selectedMonth !== null && (
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => setSelectedMonth(null)}
                    >
                      Show full year
                    </Button>
                  )}
                </Flex>
                <Stack
                  gap={2}
                  maxH="340px"
                  overflowY="auto"
                  css={{
                    scrollbarWidth: "thin",
                    scrollbarColor: "rgba(255, 255, 255, 0.22) transparent",
                    "&::-webkit-scrollbar": { width: "5px" },
                    "&::-webkit-scrollbar-track": { background: "transparent" },
                    "&::-webkit-scrollbar-thumb": {
                      background: "rgba(255, 255, 255, 0.22)",
                      borderRadius: "full",
                    },
                    "&::-webkit-scrollbar-thumb:hover": {
                      background: "rgba(255, 255, 255, 0.38)",
                    },
                  }}
                >
                  {selectedLibraryFilter === "ADDED" ? (
                    selectedAdditions.length ? (
                      selectedAdditions.map((game) => (
                        <Flex
                          key={`${game.title}-${game.date}`}
                          justify="space-between"
                          gap={3}
                          p={2}
                          borderBottomWidth="1px"
                          borderColor="whiteAlpha.200"
                        >
                          <Box minW={0}>
                            <Flex align="center" gap={2} minW={0}>
                              <Box
                                as="span"
                                role="img"
                                aria-label="Added"
                                w="8px"
                                h="8px"
                                flexShrink={0}
                                borderRadius="full"
                                bg="purple.300"
                              />
                              <Text fontWeight="medium" truncate>
                                {game.title}
                              </Text>
                            </Flex>
                            <Text fontSize="xs" opacity={0.6}>
                              {game.store || "No store"}
                            </Text>
                          </Box>
                          <Text fontSize="sm" flexShrink={0}>
                            {new Date(game.date).toLocaleDateString()}
                          </Text>
                        </Flex>
                      ))
                    ) : (
                      <Text opacity={0.65}>
                        {`No games added in ${periodLabel}.`}
                      </Text>
                    )
                  ) : selectedTimeline.length ? (
                    selectedTimeline.map((game) => (
                      <Flex
                        key={`${game.igdbId}-${game.date}`}
                        justify="space-between"
                        gap={3}
                        p={2}
                        borderBottomWidth="1px"
                        borderColor="whiteAlpha.200"
                      >
                        <Box minW={0}>
                          <Flex align="center" gap={2} minW={0}>
                            <Box
                              as="span"
                              role="img"
                              aria-label={
                                game.status === "DROPPED"
                                  ? "Dropped"
                                  : "Completed"
                              }
                              w="8px"
                              h="8px"
                              flexShrink={0}
                              borderRadius="full"
                              bg={
                                game.status === "DROPPED"
                                  ? "red.300"
                                  : "green.300"
                              }
                            />
                            <Text fontWeight="medium" truncate>
                              {game.title}
                            </Text>
                            {game.priority === "FAVORITE" && (
                              <Text
                                as="span"
                                role="img"
                                aria-label="Favorite"
                                color="orange.300"
                                fontSize="sm"
                                flexShrink={0}
                              >
                                ★
                              </Text>
                            )}
                          </Flex>
                          <Text fontSize="xs" opacity={0.6}>
                            {game.store || "No store"}
                          </Text>
                        </Box>
                        <Box textAlign="right" flexShrink={0}>
                          <Text fontSize="sm">
                            {new Date(game.date).toLocaleDateString()}
                          </Text>
                          <Text fontSize="xs" opacity={0.6}>
                            {game.estimatedHours ?? 0}h
                          </Text>
                        </Box>
                      </Flex>
                    ))
                  ) : (
                    <Text opacity={0.65}>
                      {`No closed games in ${periodLabel}.`}
                    </Text>
                  )}
                </Stack>
              </Box>

              <Box p={4} borderWidth="1px" borderRadius="lg">
                <Heading size="sm">Library status</Heading>
                <Text fontSize="sm" opacity={0.65} mb={4}>
                  Current state of your backlog
                </Text>
                <Stack gap={3}>
                  {stats.byStatus
                    .filter((status) => status.status !== "PLAYING")
                    .map((status) => {
                      const filter: LibraryFilter | null =
                        status.status === "COMPLETED" ||
                        status.status === "DROPPED"
                          ? status.status
                          : null;

                      if (filter) {
                        return (
                          <Button
                            key={status.status}
                            variant={
                              selectedLibraryFilter === filter
                                ? "solid"
                                : "outline"
                            }
                            w="full"
                            justifyContent="space-between"
                            aria-pressed={selectedLibraryFilter === filter}
                            onClick={() =>
                              setSelectedLibraryFilter((current) =>
                                current === filter ? null : filter,
                              )
                            }
                          >
                            <Text>{status.status.replaceAll("_", " ")}</Text>
                            <Badge>{status.count}</Badge>
                          </Button>
                        );
                      }

                      return (
                        <Flex
                          key={status.status}
                          justify="space-between"
                          align="center"
                          p={3}
                          borderWidth="1px"
                          borderRadius="md"
                        >
                          <Text>{status.status.replaceAll("_", " ")}</Text>
                          <Badge>{status.count}</Badge>
                        </Flex>
                      );
                    })}
                  <Button
                    variant={
                      selectedLibraryFilter === "ADDED" ? "solid" : "outline"
                    }
                    w="full"
                    justifyContent="space-between"
                    aria-pressed={selectedLibraryFilter === "ADDED"}
                    onClick={() =>
                      setSelectedLibraryFilter((current) =>
                        current === "ADDED" ? null : "ADDED",
                      )
                    }
                  >
                    <Text>ADDED</Text>
                    <Badge>{periodAdditions.length}</Badge>
                  </Button>
                  <Button
                    variant={
                      selectedLibraryFilter === "FAVORITES"
                        ? "solid"
                        : "outline"
                    }
                    w="full"
                    justifyContent="space-between"
                    aria-pressed={selectedLibraryFilter === "FAVORITES"}
                    onClick={() =>
                      setSelectedLibraryFilter((current) =>
                        current === "FAVORITES" ? null : "FAVORITES",
                      )
                    }
                  >
                    <Text>FAVORITES</Text>
                    <Badge>{stats.summary.favoriteGames}</Badge>
                  </Button>
                  <Text fontSize="xs" opacity={0.6} mt={2}>
                    Currently dropped games: {stats.summary.droppedGames}. Their
                    estimated hours are excluded from the completed total.
                  </Text>
                </Stack>
              </Box>
            </Grid>
          </Stack>
        )}
      </Box>
    </Box>
  );
}
