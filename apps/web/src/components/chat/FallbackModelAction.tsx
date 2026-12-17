import type { ModelSelection } from "@t3tools/contracts";
import { modelSelectionKey } from "@t3tools/shared/modelProfiles";
import { useGT } from "gt-react";
import { ChevronDownIcon } from "lucide-react";

import { Button } from "../ui/button";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../ui/menu";

export function FallbackModelAction(props: {
  readonly candidates: ReadonlyArray<ModelSelection>;
  readonly onSelectModel: (selection: ModelSelection) => void;
  readonly disabled?: boolean;
  readonly buttonSize?: "xs" | "sm";
  readonly buttonVariant?: "outline" | "default";
}) {
  const gt = useGT();
  const primary = props.candidates[0];
  if (!primary) return null;
  const size = props.buttonSize ?? "xs";
  const variant = props.buttonVariant ?? "outline";

  if (props.candidates.length === 1) {
    return (
      <Button
        size={size}
        variant={variant}
        disabled={props.disabled}
        onClick={() => props.onSelectModel(primary)}
        title={primary.model}
      >
        {gt("Use {model}", { model: primary.model })}
      </Button>
    );
  }

  return (
    <span className="inline-flex items-center gap-1">
      <Button
        size={size}
        variant={variant}
        disabled={props.disabled}
        onClick={() => props.onSelectModel(primary)}
        title={primary.model}
      >
        {gt("Use {model}", { model: primary.model })}
      </Button>
      <Menu>
        <MenuTrigger
          disabled={props.disabled}
          render={
            <Button
              size={size === "sm" ? "icon-sm" : "icon-xs"}
              variant={variant}
              disabled={props.disabled}
              aria-label={gt("Choose fallback model")}
              title={gt("Choose fallback model")}
            />
          }
        >
          <ChevronDownIcon />
        </MenuTrigger>
        <MenuPopup align="end">
          {props.candidates.map((candidate) => (
            <MenuItem
              key={modelSelectionKey(candidate)}
              onClick={() => props.onSelectModel(candidate)}
            >
              <span className="truncate">{candidate.model}</span>
            </MenuItem>
          ))}
        </MenuPopup>
      </Menu>
    </span>
  );
}
