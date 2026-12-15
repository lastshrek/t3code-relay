import { UsageProviderKind } from "@t3tools/contracts";
import * as Schema from "effect/Schema";

import { getLocalStorageItem, writeLocalStorageValue } from "../../hooks/useLocalStorage";

export const USAGE_PAGE_PREFERENCES_STORAGE_KEY = "t3code:usage-page-preferences:v1";
export const UsagePagePreferencesSchema = Schema.Struct({
  metric: Schema.Literals(["cost", "tokens", "limits"]),
  windowDays: Schema.Literals([1, 7, 30, 90]),
  hiddenProviders: Schema.optional(Schema.Array(UsageProviderKind)),
});
export type UsagePagePreferences = typeof UsagePagePreferencesSchema.Type;

export const DEFAULT_USAGE_PAGE_PREFERENCES: UsagePagePreferences = {
  metric: "limits",
  windowDays: 30,
};

export function readUsagePagePreferences(): UsagePagePreferences {
  try {
    return (
      getLocalStorageItem(USAGE_PAGE_PREFERENCES_STORAGE_KEY, UsagePagePreferencesSchema) ??
      DEFAULT_USAGE_PAGE_PREFERENCES
    );
  } catch (error) {
    console.error("Could not read Usage page preferences.", error);
    return DEFAULT_USAGE_PAGE_PREFERENCES;
  }
}

export function saveUsagePagePreferences(preferences: UsagePagePreferences): void {
  try {
    writeLocalStorageValue(
      USAGE_PAGE_PREFERENCES_STORAGE_KEY,
      preferences,
      DEFAULT_USAGE_PAGE_PREFERENCES,
      UsagePagePreferencesSchema,
    );
  } catch (error) {
    console.error("Could not save Usage page preferences.", error);
  }
}
