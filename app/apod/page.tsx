import type { Metadata } from "next";
import { DEFAULT_LOCALE, DICTIONARIES } from "@/app/i18n/dictionaries";
import ApodApp from "@/components/apod/ApodApp";

export const metadata: Metadata = {
  title: DICTIONARIES[DEFAULT_LOCALE].tabs.apod,
};

export default function ApodPage() {
  return <ApodApp />;
}
