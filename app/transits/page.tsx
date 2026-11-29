import type { Metadata } from "next";
import { DEFAULT_LOCALE, DICTIONARIES } from "@/app/i18n/dictionaries";
import TransitsApp from "@/components/transits/TransitsApp";

export const metadata: Metadata = {
  title: DICTIONARIES[DEFAULT_LOCALE].tabs.transits,
};

export default function TransitsPage() {
  return <TransitsApp />;
}
