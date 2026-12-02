import { SearchX } from "lucide-react";
import { AdminContainer } from "@/components/admin/page-header";
import { ButtonLink, EmptyState } from "@/components/ui";

export default function AdminNotFound() {
  return (
    <AdminContainer width="narrow">
      <EmptyState
        icon={<SearchX />}
        title="We could not find that page"
        description="The invitation may have been deleted, or the link is incomplete. পেজটি খুঁজে পাওয়া যায়নি।"
        action={<ButtonLink href="/admin">Back to dashboard</ButtonLink>}
      />
    </AdminContainer>
  );
}
