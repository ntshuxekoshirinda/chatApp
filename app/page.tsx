import { redirect } from "next/navigation";

export default function RootPage() {
  // Automatically redirect anyone landing on http://localhost:3000/ over to the login screen
  redirect("/login");
}