"use client";

import type { Game, GameStatus } from "@/lib/types";
import { EditIcon, TimeIcon, ViewIcon } from "@chakra-ui/icons";
import {
  Badge,
  Box,
  Flex,
  HStack,
  IconButton,
  Image,
  Stack,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useState } from "react";
import GameViewDialog from "./GameViewDialog";
import StoreIcon from "@/lib/storeIcons";
import AddGameDialog from "./AddGameDialog";
import { PriorityOption, StatusOption, StoreOption } from "@/lib/gameOptions";
import { toaster } from "./ui/toaster";
import { apiSend } from "@/lib/api";
import { Tooltip } from "./ui/tooltip";

type Props = Game & {
  genreOptions: string[];
  handleAddToQueue: (igdbId: number) => void;
  onGamePatched?: (updated: Game) => void;
  onGameDeleted?: (igdbId: number) => void;
  onQueueChanged?: () => void;
  onGameDeletedLocal?: (igdbId: number) => void;
};

export default function GameCard(props: Props) {
  const {
    igdbId,
    title,
    releaseYear,
    priority,
    store,
    coverUrl,
    handleAddToQueue,
    status,
    estimatedHours,
  } = props;

  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formStore, setFormStore] = useState<StoreOption>(store as StoreOption);
  const [formPriority, setFormPriority] = useState<PriorityOption>(
    (priority as PriorityOption) ?? "MAYBE_SOMEDAY",
  );
  const [formStatus, setFormStatus] = useState<StatusOption>(
    status as StatusOption,
  );
  const [formHours, setFormHours] = useState<number | "">(estimatedHours ?? "");
  const [formGenres, setFormGenres] = useState<string[]>(props.genres ?? []);
  const [formCompletedAt, setFormCompletedAt] = useState("");

  function dateInputValue(value: string | null) {
    return value ? value.slice(0, 10) : "";
  }

  function openEdit() {
    // Poblar SIEMPRE desde props para evitar stale state
    setFormStore((store as StoreOption) ?? "Steam");
    setFormPriority((priority as PriorityOption) ?? "MAYBE_SOMEDAY");
    setFormStatus((status as StatusOption) ?? "BACKLOG");
    setFormHours(estimatedHours ?? "");
    setFormGenres(props.genres ?? []);
    setFormCompletedAt(dateInputValue(props.completedAt));
    setEditOpen(true);
  }

  function closeEdit() {
    setEditOpen(false);
  }

  async function confirmEdit() {
    // si tu API edita por id:
    if (typeof igdbId !== "number") {
      toaster.create({ type: "error", description: "Missing game id" });
      return;
    }

    setSaving(true);
    try {
      await apiSend(`/games/${igdbId}`, "PATCH", {
        store: formStore,
        priority: formPriority,
        estimatedHours: formHours === "" ? null : formHours,
        genres: formGenres,
        completedAt: formCompletedAt || null,
        status: formStatus,
      });

      props.onGamePatched?.({
        ...props,
        store: formStore,
        priority: formPriority,
        estimatedHours: formHours === "" ? null : formHours,
        genres: formGenres,
        completedAt: formCompletedAt
          ? `${formCompletedAt}T12:00:00.000Z`
          : null,
        status: formStatus as GameStatus,
      });

      toaster.create({ type: "success", description: `"${title}" updated!` });
      closeEdit();
    } catch (e: unknown) {
      toaster.create({
        type: "error",
        description: e instanceof Error ? e.message : "Failed to update game",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box
      p={3}
      borderWidth="1px"
      borderRadius="lg"
      position="relative"
      h="100%"
      display="flex"
      flexDirection="column"
    >
      {/* store icon */}
      <Box
        position="absolute"
        top={-1}
        right={3}
        h={10}
        bg="white"
        borderRadius="0 0 4px 4px"
        boxShadow="sm"
        display="flex"
        alignItems="center"
        justifyContent="center"
        zIndex={1}
        p={1}
      >
        <StoreIcon name={store} />
      </Box>

      {/* top content */}
      <Flex gap={3} align="stretch" flex={1}>
        {/* text */}
        <Stack gap={2} minW={0} flex={1}>
          <VStack justify={"space-between"} h={"full"}>
            <Box>
              <Tooltip
                content={
                  title +
                  (typeof releaseYear === "number" ? ` (${releaseYear})` : "")
                }
              >
                <Text fontWeight="bold" truncate lineClamp="2">
                  {title}
                  {typeof releaseYear === "number" ? ` (${releaseYear})` : ""}
                </Text>
              </Tooltip>

              <HStack wrap="wrap" gap={2} mt={1}>
                {priority ? (
                  <Badge>{priority.replaceAll("_", " ")}</Badge>
                ) : (
                  <Badge opacity={0.7}>No priority</Badge>
                )}
                <Badge>{status ?? "BACKLOG"}</Badge>
              </HStack>
            </Box>
            <Flex justify="space-between" w="full" align="center" gap={2}>
              {estimatedHours ? (
                <Tooltip content={`${estimatedHours} hours`}>
                  <HStack
                    gap={1}
                    aria-label={`${estimatedHours} hours`}
                    flexShrink={0}
                  >
                    <Text>{estimatedHours} Hr.</Text>
                  </HStack>
                </Tooltip>
              ) : (
                <Text flexShrink={0}>-</Text>
              )}
            </Flex>
          </VStack>
        </Stack>

        {/* cover */}
        <VStack flexShrink={0} w={{ base: "92px", md: "110px" }} gap={0}>
          <Box
            w="full"
            h={{ base: "128px", md: "148px" }}
            borderTopRadius="md"
            borderBottomRadius="0"
            overflow="hidden"
            bg="blackAlpha.200"
          >
            {coverUrl ? (
              <Image
                src={coverUrl}
                alt={`${title} cover`}
                w="100%"
                h="100%"
                objectFit="cover"
              />
            ) : null}
          </Box>
          <Flex
            w="full"
            h={6}
            px={2}
            align="center"
            justify="center"
            overflow="hidden"
            borderTopRadius="0"
            borderBottomRadius="sm"
            bg={props.genres?.length ? "white" : "transparent"}
            color="gray.800"
          >
            {!!props.genres?.length && (
              <Text fontSize="xs" fontWeight="medium" truncate>
                {props.genres[0]}
              </Text>
            )}
          </Flex>
        </VStack>
      </Flex>

      {/* actions */}
      <Flex w="full" justify="space-between" gap={2} mt="auto" pt={3}>
        <IconButton
          aria-label="Edit game"
          variant="outline"
          size="sm"
          onClick={openEdit}
        >
          <EditIcon boxSize={3} />
        </IconButton>

        <IconButton
          aria-label="View game"
          variant="outline"
          size="sm"
          flex={1}
          onClick={() => setOpen(true)}
        >
          <ViewIcon />
        </IconButton>

        <IconButton
          onClick={() => {
            if (typeof igdbId === "number") handleAddToQueue(igdbId);
          }}
          aria-label="add to queue"
          variant="outline"
          size="sm"
        >
          +
        </IconButton>
      </Flex>

      <GameViewDialog
        open={open}
        onOpenChange={setOpen}
        game={props}
        onAddToQueue={handleAddToQueue}
        onQueueChanged={props.onQueueChanged}
        onDeleted={props.onGameDeleted}
      />

      <AddGameDialog
        mode="edit"
        open={editOpen}
        onOpenChange={setEditOpen}
        game={props}
        store={formStore}
        onStoreChange={setFormStore}
        priority={formPriority}
        onPriorityChange={setFormPriority}
        status={formStatus}
        onStatusChange={setFormStatus}
        estimatedHours={formHours}
        onEstimatedHoursChange={setFormHours}
        genreOptions={props.genreOptions}
        genres={formGenres}
        onGenresChange={setFormGenres}
        completedAt={formCompletedAt}
        onCompletedAtChange={setFormCompletedAt}
        onConfirm={confirmEdit}
        onCancel={closeEdit}
        isSaving={saving}
      />
    </Box>
  );
}
