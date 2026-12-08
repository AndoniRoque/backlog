"use client";

import {
  GAME_GENRE_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  StatusOption,
  STORE_OPTIONS,
} from "@/lib/gameOptions";
import type { Game } from "@/lib/types";
import {
  Button,
  Checkbox,
  Dialog,
  Field,
  Flex,
  Input,
  NativeSelect,
} from "@chakra-ui/react";

export type StoreOption = (typeof STORE_OPTIONS)[number];
export type PriorityOption = (typeof PRIORITY_OPTIONS)[number];

type Props = {
  mode: "create" | "edit";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  game: Game | null;
  store: StoreOption;
  onStoreChange: (v: StoreOption) => void;
  priority: PriorityOption;
  onPriorityChange: (v: PriorityOption) => void;
  status?: StatusOption;
  onStatusChange?: (s: StatusOption) => void;
  estimatedHours: number | "";
  onEstimatedHoursChange: (v: number | "") => void;
  genreOptions?: string[];
  genres?: string[];
  onGenresChange?: (genres: string[]) => void;
  completedAt?: string;
  onCompletedAtChange?: (v: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
  isSaving?: boolean;
};

export default function AddGameDialog({
  mode,
  open,
  onOpenChange,
  game,
  store,
  onStoreChange,
  priority,
  onPriorityChange,
  status,
  onStatusChange,
  estimatedHours,
  onEstimatedHoursChange,
  genreOptions = [],
  genres = [],
  onGenresChange,
  completedAt = "",
  onCompletedAtChange = () => {},
  onConfirm,
  onCancel,
  isSaving,
}: Props) {
  const availableGenreOptions = Array.from(
    new Set([...GAME_GENRE_OPTIONS, ...genreOptions, ...genres]),
  ).sort((a, b) => a.localeCompare(b));

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(d) => onOpenChange(d.open)}
      size="md"
    >
      <Dialog.Backdrop />
      <Dialog.Positioner>
        <Dialog.Content>
          <Dialog.CloseTrigger onClick={onCancel} />
          <Dialog.Header>
            <Dialog.Title>
              {mode === "edit" ? "Edit Game" : "Create Game"}{" "}
              {game?.title ? `— ${game.title}` : ""}
            </Dialog.Title>
          </Dialog.Header>

          <Dialog.Body>
            <Field.Root mb="4">
              <Field.Label>Store</Field.Label>
              <NativeSelect.Root>
                <NativeSelect.Field
                  value={store}
                  onChange={(e) => onStoreChange(e.target.value as StoreOption)}
                >
                  {STORE_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Field.Root>

            <Field.Root mb="4">
              <Field.Label>Priority</Field.Label>
              <NativeSelect.Root>
                <NativeSelect.Field
                  value={priority}
                  onChange={(e) =>
                    onPriorityChange(e.target.value as PriorityOption)
                  }
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p.replaceAll("_", " ")}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Field.Root>

            {mode === "edit" && (
              <Field.Root mb={"4"}>
                <Field.Label>Status</Field.Label>
                <NativeSelect.Root>
                  <NativeSelect.Field
                    value={status}
                    onChange={(e) =>
                      onStatusChange?.(e.target.value as StatusOption)
                    }
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Field.Root>
            )}

            {mode === "edit" && (
              <Field.Root mb="4">
                <Field.Label>Genres</Field.Label>
                <Flex gap={3} wrap="wrap" maxH="160px" overflowY="auto">
                  {availableGenreOptions.map((genre) => (
                    <Checkbox.Root
                      key={genre}
                      size="sm"
                      checked={genres.includes(genre)}
                      onCheckedChange={({ checked }) => {
                        onGenresChange?.(
                          checked === true
                            ? [...genres, genre]
                            : genres.filter((value) => value !== genre),
                        );
                      }}
                    >
                      <Checkbox.HiddenInput />
                      <Checkbox.Control>
                        <Checkbox.Indicator />
                      </Checkbox.Control>
                      <Checkbox.Label>{genre}</Checkbox.Label>
                    </Checkbox.Root>
                  ))}
                </Flex>
              </Field.Root>
            )}

            <Field.Root>
              <Field.Label>Estimated hours (optional)</Field.Label>
              <Input
                inputMode="numeric"
                value={estimatedHours}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw.trim() === "") return onEstimatedHoursChange("");
                  const n = Number(raw);
                  onEstimatedHoursChange(Number.isFinite(n) ? n : "");
                }}
                placeholder="e.g. 12"
              />
            </Field.Root>

            {mode === "edit" && (
              <Field.Root mt="4">
                <Field.Label>Completion date (optional)</Field.Label>
                <Input
                  type="date"
                  value={completedAt}
                  onChange={(event) => onCompletedAtChange(event.target.value)}
                />
              </Field.Root>
            )}
          </Dialog.Body>

          <Dialog.Footer gap="2">
            <Button variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
            <Button
              colorPalette="blue"
              onClick={onConfirm}
              loading={!!isSaving}
              disabled={!game || typeof game.igdbId !== "number"}
            >
              {mode === "edit" ? "Edit" : "Add"}
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>
  );
}
