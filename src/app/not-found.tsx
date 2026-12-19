import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container flex min-h-[60vh] flex-col items-center justify-center gap-3 py-12 text-center">
      <SearchX className="h-10 w-10 text-slate-300" />
      <h1 className="text-xl font-bold">Page not found · Không tìm thấy trang</h1>
      <p className="max-w-md text-sm text-muted">The test or deck you are looking for does not exist. If you just installed the app, run the seed script first.</p>
      <Button asChild>
        <Link href="/">Back to dashboard</Link>
      </Button>
    </div>
  );
}
