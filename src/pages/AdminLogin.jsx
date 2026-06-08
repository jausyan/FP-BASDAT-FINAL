import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { supabase } from "../lib/supabase"
import { setAdminUser, getAdminUser } from "../lib/authSession"
import bcrypt from "bcryptjs"

export default function AdminLogin() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  })
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  useEffect(() => {
    // If already logged in as admin, redirect to admin panel
    if (getAdminUser()) {
      navigate("/admin")
    }
  }, [navigate])

  const handleChange = (field) => (event) => {
    setFormData((prev) => ({ ...prev, [field]: event.target.value }))
  }

  const handleLogin = async (event) => {
    event.preventDefault()
    setErrorMessage("")
    setLoading(true)

    try {
      // Fetch admin user by email
      const { data, error } = await supabase
        .from("admin_users")
        .select("id, username, email, password_hash")
        .eq("email", formData.email)
        .maybeSingle()

      if (error) throw error

      if (!data) {
        setErrorMessage("Email atau password salah.")
        setLoading(false)
        return
      }

      // Verify bcrypt password
      const isMatch = await bcrypt.compare(formData.password, data.password_hash)

      if (!isMatch) {
        setErrorMessage("Email atau password salah.")
        setLoading(false)
        return
      }

      // Success - save session and navigate
      setAdminUser(data)
      navigate("/admin")
    } catch (error) {
      console.error("Admin login error:", error)
      setErrorMessage("Terjadi kesalahan sistem. Silakan coba lagi.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-[#0F2A5F] to-[#1E4DB7]">
      <form className="bg-white w-[400px] p-8 rounded-2xl shadow-2xl" onSubmit={handleLogin}>
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-[#0F2A5F]">Ticket<span className="text-[#F5B041]">Mu</span></h1>
          <p className="text-slate-500 mt-2 font-medium">Admin Panel Access</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              value={formData.email}
              onChange={handleChange("email")}
              placeholder="admin@ticketmu.com"
              className="w-full p-3 rounded-xl border border-slate-200 focus:border-[#F5B041] focus:ring-2 focus:ring-yellow-100 outline-none transition"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              value={formData.password}
              onChange={handleChange("password")}
              placeholder="••••••••"
              className="w-full p-3 rounded-xl border border-slate-200 focus:border-[#F5B041] focus:ring-2 focus:ring-yellow-100 outline-none transition"
              required
            />
          </div>

          {errorMessage && (
            <div className="p-3 bg-red-50 border border-red-100 rounded-lg">
              <p className="text-xs text-red-600 font-medium text-center">{errorMessage}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#F5B041] hover:bg-[#e09e34] text-black py-3 rounded-xl font-bold shadow-lg transition disabled:opacity-50 mt-4"
          >
            {loading ? "Verifying..." : "Masuk ke Dashboard"}
          </button>
        </div>

        <p className="text-center text-xs text-slate-400 mt-8">
          &copy; {new Date().getFullYear()} TicketMu. Restricted Access.
        </p>
      </form>
    </div>
  )
}
