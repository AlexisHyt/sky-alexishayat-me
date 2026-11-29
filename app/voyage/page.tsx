import type { Metadata } from "next";
import { DEFAULT_LOCALE, DICTIONARIES } from "@/app/i18n/dictionaries";
import VoyageApp from "@/components/voyage/VoyageApp";

export const metadata: Metadata = {
  title: DICTIONARIES[DEFAULT_LOCALE].tabs.voyage,
};

export default function VoyagePage() {
  return <VoyageApp />;
}
