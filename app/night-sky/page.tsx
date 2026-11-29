import type { Metadata } from "next";
import { DEFAULT_LOCALE, DICTIONARIES } from "@/app/i18n/dictionaries";
import NightSkyApp from "@/components/night-sky/NightSkyApp";

export const metadata: Metadata = {
  title: DICTIONARIES[DEFAULT_LOCALE].tabs.night,
};

export default function NightSkyPage() {
  return <NightSkyApp />;
}
