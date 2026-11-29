import type { Metadata } from "next";
import { DEFAULT_LOCALE, DICTIONARIES } from "@/app/i18n/dictionaries";
import WeatherApp from "@/components/weather/WeatherApp";

export const metadata: Metadata = {
  title: DICTIONARIES[DEFAULT_LOCALE].tabs.weather,
};

export default function WeatherPage() {
  return <WeatherApp />;
}
