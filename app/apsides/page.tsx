import type { Metadata } from "next";
import { DEFAULT_LOCALE, DICTIONARIES } from "@/app/i18n/dictionaries";
import ApsidesApp from "@/components/apsides/ApsidesApp";

export const metadata: Metadata = {
  title: DICTIONARIES[DEFAULT_LOCALE].tabs.apsides,
};

export default function ApsidesPage() {
  return <ApsidesApp />;
}
