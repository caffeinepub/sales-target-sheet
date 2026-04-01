import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  BackendEntryPayment,
  SaleCategoryTarget,
  UserProfile,
} from "../backend.d";
import { useActor } from "./useActor";

export function useGetCallerUserProfile() {
  const { actor, isFetching: actorFetching } = useActor();
  const query = useQuery<UserProfile | null>({
    queryKey: ["currentUserProfile"],
    queryFn: async () => {
      if (!actor) throw new Error("Actor not available");
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !actorFetching,
    retry: false,
  });
  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useIsAdmin() {
  const { actor, isFetching: actorFetching } = useActor();
  return useQuery<boolean>({
    queryKey: ["isAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isCallerAdmin();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useListAllUsers() {
  const { actor, isFetching: actorFetching } = useActor();
  return useQuery<UserProfile[]>({
    queryKey: ["allUsers"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listAllUsers();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useEntriesForMonth(monthName: string) {
  const { actor, isFetching: actorFetching } = useActor();
  return useQuery<BackendEntryPayment[]>({
    queryKey: ["entriesForMonth", monthName],
    queryFn: async () => {
      if (!actor || !monthName) return [];
      return actor.allBackendEntryPaymentsForMonth(monthName);
    },
    enabled: !!actor && !actorFetching && !!monthName,
  });
}

export function useEntriesForUserMonth(monthName: string, userId: string) {
  const { actor, isFetching: actorFetching } = useActor();
  return useQuery<BackendEntryPayment[]>({
    queryKey: ["entriesForUserMonth", monthName, userId],
    queryFn: async () => {
      if (!actor || !monthName || !userId) return [];
      return actor.allBackendEntryPaymentsForUserForMonth(monthName, userId);
    },
    enabled: !!actor && !actorFetching && !!monthName && !!userId,
  });
}

export function useSaveEntry() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (entry: BackendEntryPayment) => {
      if (!actor) throw new Error("Actor not available");
      return actor.saveNewEntryForMonth(entry);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["entriesForMonth"] });
      queryClient.invalidateQueries({ queryKey: ["entriesForUserMonth"] });
    },
  });
}

export function useUpdateEntry() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (entry: BackendEntryPayment) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateEntryForMonth(entry);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["entriesForMonth"] });
      queryClient.invalidateQueries({ queryKey: ["entriesForUserMonth"] });
    },
  });
}

export function useUpdateOwnAchievements() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      monthName,
      categoryUpdates,
    }: {
      monthName: string;
      categoryUpdates: SaleCategoryTarget[];
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateOwnAchievements(monthName, categoryUpdates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["entriesForUserMonth"] });
    },
  });
}

export function useSaveCallerProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error("Actor not available");
      return actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

export function useAllMonths() {
  const { actor, isFetching: actorFetching } = useActor();
  return useQuery<string[]>({
    queryKey: ["allMonths"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.allMonths();
    },
    enabled: !!actor && !actorFetching,
  });
}
