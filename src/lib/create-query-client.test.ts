import { onlineManager } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient } from "@/lib/create-query-client";

describe("createQueryClient", () => {
  beforeEach(() => {
    onlineManager.setOnline(false);
  });

  afterEach(() => {
    onlineManager.setOnline(true);
  });

  // CASE: The cashier charges a sale while the computer has no network.
  // VALIDATES: The mutation runs to success instead of waiting for the network.
  it("should run mutations when there is no network", async () => {
    // Arrange
    const queryClient = createQueryClient();
    const mutation = queryClient
      .getMutationCache()
      .build(queryClient, { mutationFn: async () => "order-1" });

    // Act
    void mutation.execute(undefined);

    // Assert
    await vi.waitFor(() =>
      expect(mutation.state).toMatchObject({ status: "success", isPaused: false, data: "order-1" }),
    );
  });

  // CASE: A screen reads local data while the computer has no network.
  // VALIDATES: The query fetches its data instead of waiting for the network.
  it("should fetch queries when there is no network", async () => {
    // Arrange
    const queryClient = createQueryClient();

    // Act
    void queryClient.fetchQuery({ queryKey: ["products"], queryFn: async () => ["Café"] });

    // Assert
    await vi.waitFor(() =>
      expect(queryClient.getQueryState(["products"])).toMatchObject({
        status: "success",
        fetchStatus: "idle",
        data: ["Café"],
      }),
    );
  });
});
