export default async function CustomerEditPage({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  const { customerId } = await params;
  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <div>
        <h1 className="text-xl font-semibold">SC-031 顧客マスタ編集画面</h1>
        <p className="text-sm text-gray-500">未実装（customer_id: {customerId}）</p>
      </div>
    </main>
  );
}
