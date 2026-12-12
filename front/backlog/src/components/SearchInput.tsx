"use client";
import {
  Box,
  HStack,
  IconButton,
  Input,
  Menu,
  Portal,
  Slider,
  Text,
} from "@chakra-ui/react";
import { IoFilterCircleOutline } from "react-icons/io5";

export type SortBy = "title" | "releaseYear" | "estimatedHours";
export type SortDir = "asc" | "desc";
export type HoursRange = [number, number];

type Props = {
  title: string;
  onTitleChange: (next: string) => void;
  sortBy: SortBy | null;
  sortDir: SortDir;
  onSortChange: (next: { sortBy: SortBy | null; sortDir: SortDir }) => void;
  hoursRange: HoursRange | null;
  hoursMax: number;
  onHoursRangeChange: (next: HoursRange | null) => void;
  genreOptions: string[];
  selectedGenres: string[];
  onGenreToggle: (genre: string, checked: boolean) => void;
  onClearGenreFilters: () => void;
};

function sortLabel(sortBy: SortBy | null, sortDir: SortDir) {
  if (sortBy === null) return "Sort games";
  const arrow = sortDir === "asc" ? "↑" : "↓";
  if (sortBy === "title") return `Title ${arrow}`;
  if (sortBy === "releaseYear") return `Year ${arrow}`;
  return `Hours ${arrow}`;
}

export default function SearchInput({
  title,
  onTitleChange,
  sortBy,
  sortDir,
  onSortChange,
  hoursRange,
  hoursMax,
  onHoursRangeChange,
  genreOptions,
  selectedGenres,
  onGenreToggle,
  onClearGenreFilters,
}: Props) {
  function cycleSort(nextSortBy: SortBy) {
    if (sortBy !== nextSortBy) {
      onSortChange({ sortBy: nextSortBy, sortDir: "asc" });
    } else if (sortDir === "asc") {
      onSortChange({ sortBy: nextSortBy, sortDir: "desc" });
    } else {
      onSortChange({ sortBy: null, sortDir: "asc" });
    }
  }

  const sortItems: { value: SortBy; label: string }[] = [
    { value: "title", label: "Title (A → Z)" },
    { value: "releaseYear", label: "Release year (old → new)" },
    { value: "estimatedHours", label: "Estimated hours (low → high)" },
  ];
  const hoursSliderLabels = [
    "Minimum estimated hours",
    "Maximum estimated hours",
  ];

  return (
    <HStack gap={0} w={330}>
      <Input
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        placeholder="Search by title…"
        w={{ base: "full", md: "xs" }}
      />

      <Menu.Root closeOnSelect={false}>
        <Menu.Trigger asChild>
          <IconButton
            aria-label={sortLabel(sortBy, sortDir)}
            size="sm"
            bg={"transparent"}
          >
            <IoFilterCircleOutline color="gray" />
          </IconButton>
        </Menu.Trigger>

        <Portal>
          <Menu.Positioner>
            <Menu.Content minW="300px" maxH="80vh" overflowY="auto">
              <Menu.ItemGroup>
                {sortItems.map((item) => {
                  const active = sortBy === item.value;
                  const label =
                    active && sortDir === "desc"
                      ? item.value === "title"
                        ? "Title (Z → A)"
                        : item.value === "releaseYear"
                          ? "Release year (new → old)"
                          : "Estimated hours (high → low)"
                      : item.label;

                  return (
                    <Menu.Item
                      key={item.value}
                      value={item.value}
                      onClick={() => cycleSort(item.value)}
                    >
                      {active ? "✓ " : ""}
                      {label}
                    </Menu.Item>
                  );
                })}

                <Menu.Separator />

                <Menu.ItemGroup>
                  <Text fontSize="sm" opacity={0.7}>
                    Duration range (hours)
                  </Text>
                  <Box
                    px={3}
                    py={2}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Text fontSize="sm" mb={2}>
                      {hoursRange
                        ? `${hoursRange[0]}–${hoursRange[1]} hours`
                        : `0–${hoursMax} hours`}
                    </Text>
                    <Slider.Root
                      aria-label={hoursSliderLabels}
                      min={0}
                      max={hoursMax}
                      step={1}
                      value={hoursRange ?? [0, hoursMax]}
                      onValueChange={({ value }) => {
                        if (value.length !== 2) return;
                        const [min, max] = value;
                        onHoursRangeChange(
                          min === 0 && max === hoursMax ? null : [min, max],
                        );
                      }}
                    >
                      <Slider.Control>
                        <Slider.Track>
                          <Slider.Range />
                        </Slider.Track>
                        <Slider.Thumb index={0}>
                          <Slider.HiddenInput />
                        </Slider.Thumb>
                        <Slider.Thumb index={1}>
                          <Slider.HiddenInput />
                        </Slider.Thumb>
                      </Slider.Control>
                    </Slider.Root>
                  </Box>
                </Menu.ItemGroup>
              </Menu.ItemGroup>

              <Menu.Separator />

              <Menu.ItemGroup>
                <Text fontSize="sm" opacity={0.7}>
                  Genres (must match all selected)
                </Text>
                {genreOptions.map((genre) => {
                  const selected = selectedGenres.includes(genre);
                  return (
                    <Menu.Item
                      key={genre}
                      value={`genre-${genre}`}
                      role="menuitemcheckbox"
                      aria-checked={selected}
                      onClick={() => onGenreToggle(genre, !selected)}
                    >
                      <HStack gap={2}>
                        <Text w="1em" aria-hidden="true">
                          {selected ? "✓" : ""}
                        </Text>
                        <Text>{genre}</Text>
                      </HStack>
                    </Menu.Item>
                  );
                })}
                {selectedGenres.length > 0 && (
                  <Menu.Item
                    value="clear-genres"
                    onClick={onClearGenreFilters}
                  >
                    Clear genre filters
                  </Menu.Item>
                )}
              </Menu.ItemGroup>
            </Menu.Content>
          </Menu.Positioner>
        </Portal>
      </Menu.Root>
    </HStack>
  );
}
