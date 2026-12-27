import { redirect } from "next/navigation";

/** Someone and their protection are one thing now, on one page. Kept for old links. */
export default function AdminProfilesPage() {
  redirect("/admin/users");
}
