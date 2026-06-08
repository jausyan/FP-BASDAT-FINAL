import { Routes, Route } from "react-router-dom"
import Home from "./pages/Home"
import Masuk from "./pages/Masuk"
import Daftar from "./pages/Daftar"
import Event from "./pages/Event"
import TicketRegistration from "./pages/TicketRegistration"
import MyOrder from "./pages/Order" // <-- Mengimport halaman baru pesanan saya
import Admin from "./pages/Admin"
import AdminLogin from "./pages/AdminLogin"

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/masuk" element={<Masuk />} />
      <Route path="/daftar" element={<Daftar />} />
      <Route path="/event" element={<Event />} />
      <Route path="/ticket-registration" element={<TicketRegistration />} />
      
      {/* Route Baru untuk Halaman My Order */}
      <Route path="/my-order" element={<MyOrder />} />

      {/* Route Baru untuk Admin Panel */}
      <Route path="/admin" element={<Admin />} />
      <Route path="/admin/login" element={<AdminLogin />} />
    </Routes>
  )
}

export default App