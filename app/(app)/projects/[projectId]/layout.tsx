import Sidebar from "@/components/layout/Sidebar";

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return (
    <div className="flex min-h-screen -m-6">
      <Sidebar projectId={projectId} />
      <main className="flex-1 p-6 overflow-auto">{children}</main>
    </div>
  );
}
