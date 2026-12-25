import { screen } from "@testing-library/react";
import { HomeIcon } from "lucide-react";
import { describe, expect, it } from "vitest";
import { renderRoutes } from "../../test/render-routes";
import { NavEntry } from "./nav-entry";

describe("NavEntry", () => {
  it.each([
    ["/books/%E9%9B%A8%E5%9F%8E/read", "/books/%E9%9B%A8%E5%9F%8E/read/names"],
    ["/books/雨城/read", "/books/%E9%9B%A8%E5%9F%8E/read"],
    ["/books/lore%2Fcourt/read", "/books/lore%2Fcourt/read"],
  ])("marks %s as the open page at %s", (to, at) => {
    renderRoutes([{ path: "*", element: <NavEntry to={to} label="Read" icon={HomeIcon} rail={false} /> }], at);
    expect(screen.getByRole("link", { name: "Read" })).toHaveAttribute("aria-current", "page");
  });
});
