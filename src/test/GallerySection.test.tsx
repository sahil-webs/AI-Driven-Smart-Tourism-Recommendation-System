import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import GallerySection from "@/components/GallerySection";
import { stories } from "@/data/stories";

afterEach(cleanup);

describe("gallery stories", () => {
  it("opens, moves to the next place, goes around and closes", () => {
    render(<MemoryRouter><GallerySection /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: /Tsomgo Lake/ }));
    expect(screen.getByRole("heading", { name: "Tsomgo Lake" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next place" }));
    expect(screen.getByRole("heading", { name: "Gangtok" })).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowLeft" });
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowLeft" });
    expect(screen.getByRole("heading", { name: "Spiti Valley" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("has a photo, history and a source for every place", () => {
    for (const story of stories) {
      expect(story.image).toBeTruthy();
      expect(story.timeline.events.length).toBeGreaterThan(2);
      expect(story.sources.length).toBeGreaterThan(0);
    }
  });
});
