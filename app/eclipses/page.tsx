import type { Metadata } from "next";
import { DEFAULT_LOCALE, DICTIONARIES } from "@/app/i18n/dictionaries";
import EclipsesApp from "@/components/eclipses/EclipsesApp";

export const metadata: Metadata = {
  title: DICTIONARIES[DEFAULT_LOCALE].tabs.eclipses,
};

export default function EclipsesPage() {
  return <EclipsesApp />;
}
