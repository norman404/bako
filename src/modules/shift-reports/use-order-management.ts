import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { METRICS_QUERY_KEYS } from "@/modules/metrics";

import { shiftDrizzleRepository } from "./repository";
import { getOrderDetail } from "./get-order-detail";
import { voidOrder } from "./void-order";
import { updateOrder } from "./update-order";
import type { OrderDetail, UpdateOrderInput } from "./order-management";
import type { ReopenGuard } from "./order-change-repository";

export const ORDER_QUERY_KEYS = {
  reopenable: ["shift", "reopenable-sales"] as const,
  detail: (orderId: string) => ["shift", "order", orderId] as const,
};

async function orderDetailQueryFn(orderId: string) {
  const result = await getOrderDetail(shiftDrizzleRepository, orderId);
  if (result.isErr()) throw result.error;
  return result.value;
}

export function useOrderDetail(orderId: string | null) {
  return useQuery({
    queryKey: ORDER_QUERY_KEYS.detail(orderId ?? ""),
    enabled: !!orderId,
    queryFn: () => {
      if (!orderId) throw new Error("Order ID is required");
      return orderDetailQueryFn(orderId);
    },
    staleTime: 30_000,
  });
}

/**
 * Imperative fetch for OrderDetail — for components that need to trigger a
 * fetch on a user action (e.g. a button click) rather than reactively via
 * render. Shares the query cache entry with `useOrderDetail` (same query key),
 * so components must never import `shiftDrizzleRepository` directly.
 */
export function useFetchOrderDetail() {
  const queryClient = useQueryClient();
  return (orderId: string) =>
    queryClient.fetchQuery({
      queryKey: ORDER_QUERY_KEYS.detail(orderId),
      queryFn: () => orderDetailQueryFn(orderId),
      staleTime: 30_000,
    });
}

export function useVoidOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderId: string) => {
      const result = await voidOrder(shiftDrizzleRepository, orderId);
      if (result.isErr()) throw result.error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["shift"] });
      await queryClient.invalidateQueries({ queryKey: METRICS_QUERY_KEYS.SALES });
    },
  });
}

export function useUpdateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ orderId, input }: { orderId: string; input: UpdateOrderInput }) => {
      const result = await updateOrder(shiftDrizzleRepository, orderId, input);
      if (result.isErr()) throw result.error;
      return result.value;
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ["shift"] });
      await queryClient.invalidateQueries({ queryKey: ORDER_QUERY_KEYS.detail(data.id) });
      await queryClient.invalidateQueries({ queryKey: METRICS_QUERY_KEYS.SALES });
    },
  });
}

export function useReopenableSales({ enabled }: { enabled: boolean }) {
  return useQuery({
    queryKey: ORDER_QUERY_KEYS.reopenable,
    enabled,
    queryFn: async () => {
      const result = await shiftDrizzleRepository.listReopenableSales();
      if (result.isErr()) throw result.error;
      return result.value;
    },
    staleTime: 0,
  });
}

interface ReopenOrderVariables {
  orderId: string;
  input: UpdateOrderInput;
  guard: ReopenGuard;
}

export async function refreshReopenedOrder(queryClient: QueryClient, order: OrderDetail): Promise<void> {
  queryClient.setQueryData(ORDER_QUERY_KEYS.detail(order.id), order);
  await queryClient.invalidateQueries({ queryKey: ["shift"] });
  await queryClient.invalidateQueries({ queryKey: METRICS_QUERY_KEYS.SALES });
}

export function useReopenOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ orderId, input, guard }: ReopenOrderVariables) => {
      const result = await shiftDrizzleRepository.reopenOrder(orderId, input, guard);
      if (result.isErr()) throw result.error;
      return result.value;
    },
    onSuccess: (order) => refreshReopenedOrder(queryClient, order),
  });
}
