import { type ModelProfile, ProviderInstanceId } from "@t3tools/contracts";
import { expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { render } from "../../../test/render";
import { ComposerModelProfileControl } from "./ComposerControlsBar";

const instanceId = ProviderInstanceId.make("opencode-test");
const selection = { instanceId, model: "test-model" };
const profiles: ReadonlyArray<ModelProfile> = [
  {
    id: "profile-1",
    name: "Profile One",
    thinkModels: [selection],
    executeModels: [selection],
  },
  {
    id: "profile-2",
    name: "Profile Two",
    thinkModels: [selection],
    executeModels: [selection],
  },
];

it("opens the profile menu without a Base UI group context error", async () => {
  await using screen = await render(
    <ComposerModelProfileControl
      profiles={profiles}
      activeProfileId="profile-1"
      canChange
      modelOptionsByInstance={new Map()}
      providerInstanceEntries={[]}
      onSelect={() => {}}
      onManage={() => {}}
    />,
  );

  await userEvent.click(screen.getByRole("button", { name: "Switch model profile" }));
  await expect.element(page.getByRole("menuitemradio", { name: /Profile One/ })).toBeVisible();
  await expect.element(page.getByRole("menuitemradio", { name: /Profile Two/ })).toBeVisible();
});
