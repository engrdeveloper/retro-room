import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, test } from "vitest";
import { UseCases } from "../src/pages/UseCases";

test("the use cases route renders an article for each team", () => {
  const html = renderToStaticMarkup(
    createElement(
      MemoryRouter,
      { initialEntries: ["/use-cases"] },
      createElement(
        Routes,
        null,
        createElement(Route, { path: "/use-cases", element: createElement(UseCases) }),
      ),
    ),
  );
  expect(html).toContain("A retro for the team you actually have");
  expect(html).toContain("Why each feature matters");
  expect(html).toContain("Restaurant / café");
  expect(html).toContain("Try the demo");
  expect(html).toContain('alt="Restaurant / café demo board in Retro Room');
});
