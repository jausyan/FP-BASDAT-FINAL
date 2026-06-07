export default function Sidebar() {
  return (
    <div className="w-64 h-screen bg-white shadow-md p-4">
      <h1 className="text-xl font-bold mb-6">Dashboard</h1>

      <ul className="space-y-3">
        <li className="hover:text-blue-500 cursor-pointer">Home</li>
        <li className="hover:text-blue-500 cursor-pointer">Data</li>
        <li className="hover:text-blue-500 cursor-pointer">Settings</li>
      </ul>
    </div>
  )
}