import Link from "next/link";
import { NotBuilt } from "@/components/layout/not-built";
export const metadata = { title: "Create post" };
export default function Page() {
  return (
    <>
      <NotBuilt title="Create post" phase="Phase 8" detail="Image and video uploads with type, size and file-signature checks. Text posts already work from the composer on your home feed." />
      <p className="mx-auto max-w-2xl"><Link href="/home" className="font-bold text-signal hover:underline">Write a text post on Home</Link></p>
    </>
  );
}
