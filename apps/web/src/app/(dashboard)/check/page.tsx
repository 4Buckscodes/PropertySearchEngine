import type { Metadata } from "next";
import { ListingCheck } from "./ListingCheck";

export const metadata: Metadata = { title: "Listing Check", robots: { index: false } };

export default function CheckPage() {
  return <ListingCheck />;
}
