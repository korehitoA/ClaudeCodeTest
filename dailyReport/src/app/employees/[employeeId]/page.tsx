export default async function EmployeeEditPage({
  params,
}: {
  params: Promise<{ employeeId: string }>;
}) {
  const { employeeId } = await params;
  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <div>
        <h1 className="text-xl font-semibold">SC-041 社員（営業）マスタ編集画面</h1>
        <p className="text-sm text-gray-500">未実装（employee_id: {employeeId}）</p>
      </div>
    </main>
  );
}
