// @vitest-environment jsdom
import { afterEach, it, expect, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { Auth } from "./pages/Public";
import { Timeline } from "./features/Post";
import { api } from "./services/api";
vi.mock("./services/api", () => ({ api: vi.fn(), base: "" }));
vi.mock("./context/session", () => ({
  useSession: () => ({ user: { _id: "me" }, toast: vi.fn(), login: vi.fn() }),
}));
function mount(ui) {
  return render(
    <MemoryRouter>
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        {ui}
      </QueryClientProvider>
    </MemoryRouter>,
  );
}
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
it("validates registration fields", async () => {
  mount(<Auth signup />);
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));
  expect(await screen.findAllByRole("alert")).toHaveLength(4);
  expect(api).not.toHaveBeenCalled();
});
it("shows rejected login", async () => {
  api.mockRejectedValueOnce(Error("Incorrect credentials"));
  mount(<Auth />);
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "sample@example.org" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "password123" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Incorrect credentials",
  );
});
it("shows loading, failure, retry and empty timeline", async () => {
  api
    .mockRejectedValueOnce(Error("Offline"))
    .mockResolvedValueOnce({ items: [], next: null });
  mount(<Timeline path="/feed/home" />);
  expect(screen.getByLabelText("Loading")).toBeTruthy();
  fireEvent.click(await screen.findByText("Retry"));
  expect(await screen.findByText(/No posts/)).toBeTruthy();
});
it("likes, refetches and links to comments", async () => {
  const page = (liked) => ({
    items: [
      {
        _id: "1",
        author: { username: "test", displayName: "Test" },
        content: "Today",
        createdAt: new Date(),
        liked,
        likes: Number(liked),
        comments: 2,
      },
    ],
  });
  api
    .mockResolvedValueOnce(page(false))
    .mockResolvedValueOnce({ liked: true })
    .mockResolvedValue(page(true));
  mount(<Timeline path="/feed/home" />);
  fireEvent.click(await screen.findByLabelText("Like"));
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith("/posts/1/like", "PUT", undefined),
  );
  expect(await screen.findByLabelText("Unlike")).toBeTruthy();
  expect(screen.getByText("Comments").closest("a").getAttribute("href")).toBe(
    "/posts/1",
  );
});
