import FinderIcon from "./icons/FinderIcon";
import SafariIcon from "./icons/SafariIcon";
import NotesIcon from "./icons/NotesIcon";
import CalculatorIcon from "./icons/CalculatorIcon";
import ClockIcon from "./icons/ClockIcon";
import SettingsIcon from "./icons/SettingsIcon";
import LaunchpadIcon from "./icons/LaunchpadIcon";

export const APP_ITEMS = [
  { id: "finder", name: "Finder", icon: FinderIcon },
  { id: "safari", name: "Safari", icon: SafariIcon },
  { id: "notes", name: "Notes", icon: NotesIcon },
  { id: "calculator", name: "Calculator", icon: CalculatorIcon },
  { id: "clock", name: "Clock", icon: ClockIcon },
  { id: "settings", name: "Settings", icon: SettingsIcon },
] as const;

export type AppItem = (typeof APP_ITEMS)[number];
export type AppId = AppItem["id"];

export const LAUNCHPAD_ITEM = {
  id: "launchpad",
  name: "Launchpad",
  icon: LaunchpadIcon,
} as const;

export const DOCK_ITEMS = [LAUNCHPAD_ITEM, ...APP_ITEMS] as const;
