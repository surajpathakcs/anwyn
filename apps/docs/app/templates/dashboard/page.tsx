import type { Metadata } from "next";
import { Desk } from "./desk";

export const metadata: Metadata = {
  title: "Front desk template",
  description:
    "The back office of an invented guest house: arrivals, nights sold, takings and bookings, built with Anwyn.",
};

export default function DashboardTemplate() {
  return <Desk />;
}
