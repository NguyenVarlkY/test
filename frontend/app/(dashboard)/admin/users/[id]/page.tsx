import { AdminUserEditContainer } from "@/containers/admin/AdminUserEditContainer";

export default async function AdminUserEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AdminUserEditContainer id={id} />;
}
