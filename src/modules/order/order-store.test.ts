import { beforeEach, describe, expect, it } from "vitest";

import { PRODUCT_KIND, type Product } from "@/modules/menu";
import { useOrderStore } from "./order-store";

function createProduct(overrides: Partial<Product> & Pick<Product, "id" | "name">): Product {
  return {
    categoryId: "category-a",
    menuIds: ["menu-default"],
    description: "",
    price: 1000,
    costPrice: 0,
    prepTimeMinutes: 1,
    image: "",
    isPopular: false,
    kind: PRODUCT_KIND.STANDARD,
    availabilitySchedule: null,
    components: [],
    createdAt: new Date(0),
    updatedAt: new Date(0),
    deletedAt: null,
    ...overrides,
  };
}

const TACO = createProduct({ id: "taco", name: "Taco" });
const SODA = createProduct({ id: "soda", name: "Refresco" });

function activeProductId(): string | null {
  const { activeLineId, currentOrder } = useOrderStore.getState();
  return currentOrder.find((item) => item.lineId === activeLineId)?.product.id ?? null;
}

describe("order store", () => {
  beforeEach(() => {
    useOrderStore.setState({ currentOrder: [], orderName: "" });
  });

  // CASE: The cashier enters a name while the cart is open.
  // VALIDATES: The draft stores the name so every cart view can read it.
  it("should update the draft order name when the cashier enters a name", () => {
    // Arrange
    const state = useOrderStore.getState();

    // Act
    state.setOrderName("Mesa 4");

    // Assert
    expect(useOrderStore.getState().orderName).toBe("Mesa 4");
  });

  // CASE: The cashier finishes the sale and starts a new cart.
  // VALIDATES: Clearing the cart also clears its optional name.
  it("should clear the draft order name when the cart is cleared", () => {
    // Arrange
    useOrderStore.setState({ currentOrder: [], orderName: "Mesa 4" });

    // Act
    useOrderStore.getState().clearOrder();

    // Assert
    expect(useOrderStore.getState().orderName).toBe("");
  });
});

// CASE: The cashier finishes a DiDi order and starts a local order.
// VALIDATES: The next customer never inherits the platform or app reference.
it("should reset delivery metadata when the cart is cleared", () => {
  // Arrange
  useOrderStore.getState().setChannel("didi");
  useOrderStore.getState().setDeliveryReference("APP-42");
  // Act
  useOrderStore.getState().clearOrder();
  // Assert
  expect(useOrderStore.getState()).toMatchObject({ channel: "local", deliveryReference: "", orderName: "", currentOrder: [] });
});

describe("active cart line", () => {
  beforeEach(() => {
    useOrderStore.getState().clearOrder();
  });

  // CASE: The cashier adds a taco, a soda and then another taco.
  // VALIDATES: The line of the last product added is the one ready to edit, even when it already existed.
  it("should activate the line of the last product added when it repeats an earlier line", () => {
    // Arrange
    const { addItem } = useOrderStore.getState();
    addItem(TACO);
    addItem(SODA);

    // Act
    addItem(TACO);

    // Assert
    expect(activeProductId()).toBe("taco");
  });

  // CASE: The cashier sells a bundle inside its schedule after adding a soda.
  // VALIDATES: The bundle line becomes the active one.
  it("should activate the bundle line when a composite product is added", () => {
    // Arrange
    const { addItem, addComposite } = useOrderStore.getState();
    const bundle = createProduct({ id: "bundle", name: "Combo", kind: PRODUCT_KIND.COMPOSITE });
    addItem(SODA);

    // Act
    addComposite(bundle, [{ product: TACO, quantity: 1 }]);

    // Assert
    expect(activeProductId()).toBe("bundle");
  });

  // CASE: The cashier taps the line that is already open.
  // VALIDATES: The same action opens and closes a line.
  it("should close the active line when it is toggled again", () => {
    // Arrange
    useOrderStore.getState().addItem(TACO);
    const [line] = useOrderStore.getState().currentOrder;

    // Act
    useOrderStore.getState().toggleLine(line?.lineId ?? "");

    // Assert
    expect(useOrderStore.getState().activeLineId).toBeNull();
  });

  // CASE: The cashier lowers the only unit of the open line to zero.
  // VALIDATES: No line stays active after its product leaves the cart.
  it("should leave no active line when its last unit is removed", () => {
    // Arrange
    useOrderStore.getState().addItem(TACO);
    const [line] = useOrderStore.getState().currentOrder;

    // Act
    useOrderStore.getState().decrementItemQuantity(line?.lineId ?? "");

    // Assert
    expect(useOrderStore.getState().activeLineId).toBeNull();
  });

  // CASE: The cashier lowers a line from two units to one.
  // VALIDATES: The line stays open so it can be adjusted again.
  it("should keep the line active when it still has units", () => {
    // Arrange
    const { addItem } = useOrderStore.getState();
    addItem(TACO);
    addItem(TACO);
    const [line] = useOrderStore.getState().currentOrder;

    // Act
    useOrderStore.getState().decrementItemQuantity(line?.lineId ?? "");

    // Assert
    expect(activeProductId()).toBe("taco");
  });
});
