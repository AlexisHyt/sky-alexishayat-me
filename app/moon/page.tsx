import type { Metadata } from "next";
import { DEFAULT_LOCALE, DICTIONARIES } from "@/app/i18n/dictionaries";
import MoonPhasesApp from "@/components/moon/MoonPhasesApp";

export const metadata: Metadata = {
  title: DICTIONARIES[DEFAULT_LOCALE].tabs.moon,
};

export default function MoonPage() {
  return <MoonPhasesApp />;
}
