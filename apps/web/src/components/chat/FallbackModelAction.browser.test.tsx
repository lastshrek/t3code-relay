import {
  ProviderInstanceId,
  type ModelSelection,
  type OrchestrationV2ProviderFailureClass,
} from "@t3tools/contracts";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import "~/index.css";

import { render } from "../../../test/render";
import { FallbackModelAction } from "./FallbackModelAction";
import { ThreadErrorBanner } from "./ThreadErrorBanner";

const candidateA: ModelSelection = {
  instanceId: ProviderInstanceId.make("codex"),
  model: "gpt-5.4",
};
const candidateB: ModelSelection = {
  instanceId: ProviderInstanceId.make("claudeAgent"),
  model: "claude-opus-4-6",
};

it("renders a single action button when only one fallback candidate remains", async () => {
  const onSelectModel = vi.fn();
  await using screen = await render(
    <FallbackModelAction candidates={[candidateA]} onSelectModel={onSelectModel} />,
  );

  await userEvent.click(screen.getByRole("button", { name: "Use gpt-5.4" }));
  expect(onSelectModel).toHaveBeenCalledTimes(1);
  expect(onSelectModel).toHaveBeenCalledWith(candidateA);
  expect(screen.container.querySelector('[aria-label="Choose fallback model"]')).toBeNull();
});

it("offers a candidate selector menu when multiple fallback candidates exist", async () => {
  const onSelectModel = vi.fn();
  await using screen = await render(
    <FallbackModelAction candidates={[candidateA, candidateB]} onSelectModel={onSelectModel} />,
  );

  await userEvent.click(screen.getByRole("button", { name: "Choose fallback model" }));
  await userEvent.click(page.getByRole("menuitem", { name: "claude-opus-4-6" }));
  expect(onSelectModel).toHaveBeenCalledTimes(1);
  expect(onSelectModel).toHaveBeenCalledWith(candidateB);
});

it("renders fallback actions inside ThreadErrorBanner for general provider errors", async () => {
  const onSwitchModel = vi.fn();
  const failureKind = ["provider", "error"].join("_") as OrchestrationV2ProviderFailureClass;
  await using screen = await render(
    <ThreadErrorBanner
      error="Upstream provider overloaded"
      errorClass={failureKind}
      fallbackCandidates={[candidateA, candidateB]}
      onSwitchModel={onSwitchModel}
    />,
  );

  expect(screen.container.textContent).toContain("Upstream provider overloaded");
  await userEvent.click(screen.getByRole("button", { name: "Use gpt-5.4" }));
  expect(onSwitchModel).toHaveBeenCalledTimes(1);
  expect(onSwitchModel).toHaveBeenCalledWith(candidateA);
});

it("disables fallback actions while a continuation switch is pending", async () => {
  const onSelectModel = vi.fn();
  await using screen = await render(
    <FallbackModelAction
      candidates={[candidateA, candidateB]}
      onSelectModel={onSelectModel}
      disabled
    />,
  );

  expect(
    (screen.getByRole("button", { name: "Use gpt-5.4" }).element() as HTMLButtonElement).disabled,
  ).toBe(true);
  expect(
    (screen.getByRole("button", { name: "Choose fallback model" }).element() as HTMLButtonElement)
      .disabled,
  ).toBe(true);
});
