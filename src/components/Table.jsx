export default function Table() {
  const data = [
    { id: 1, nama: "Andi", nim: "123" },
    { id: 2, nama: "Budi", nim: "456" },
  ]

  return (
    <div className="bg-white rounded-xl shadow p-4">
      <h2 className="text-lg font-bold mb-4">Data Mahasiswa</h2>

      <table className="w-full">
        <thead>
          <tr className="text-left border-b">
            <th className="py-2">ID</th>
            <th>Nama</th>
            <th>NIM</th>
          </tr>
        </thead>

        <tbody>
          {data.map((item) => (
            <tr key={item.id} className="border-b">
              <td className="py-2">{item.id}</td>
              <td>{item.nama}</td>
              <td>{item.nim}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}