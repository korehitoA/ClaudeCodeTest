export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const { reportId } = await params;
  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <div>
        <h1 className="text-xl font-semibold">SC-012 日報詳細画面（自分）</h1>
        <p className="text-sm text-gray-500">未実装（report_id: {reportId}）</p>
      </div>
    </main>
  );
}
