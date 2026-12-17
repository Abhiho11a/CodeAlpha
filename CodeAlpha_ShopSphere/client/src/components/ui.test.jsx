// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { render, fireEvent, screen } from "@testing-library/react";
import { Counter, Price, Photo } from "./ui";
import { delivery } from "../pages/Account";
it("caps quantity and shows INR with discounted price", () => {
  const change = vi.fn();
  render(
    <>
      <Counter max={2} value={2} onChange={change} />
      <Price p={{ discountPrice: 10050, price: 15000 }} />
    </>,
  );
  fireEvent.click(screen.getByLabelText("Increase"));
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(screen.getByLabelText("Decrease"));
  expect(change).toHaveBeenCalledWith(1);
  expect(screen.getByText(/₹100.5/)).toBeTruthy();
});
it("validates delivery phone and PIN", () => {
  const data = {
    name: "Test",
    address: "Street 1",
    phone: "1234567890",
    city: "Pune",
    state: "MH",
    postalCode: "411001",
  };
  expect(delivery.safeParse(data).success).toBe(true);
  expect(delivery.safeParse({ ...data, phone: "123" }).success).toBe(false);
  expect(delivery.safeParse({ ...data, postalCode: "001" }).success).toBe(
    false,
  );
});
it("stops image retries after a failed fallback", () => {
  render(<Photo src="/images/missing.webp" alt="Test speaker" />);
  const img = screen.getByAltText("Test speaker");
  fireEvent.error(img);
  expect(img.getAttribute("src")).toBe("/fallback.svg");
  const writes = vi.spyOn(img, "src", "set");
  fireEvent.error(img);
  expect(writes).not.toHaveBeenCalled();
  writes.mockRestore();
});
