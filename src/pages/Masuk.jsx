import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { setCurrentUser } from "../lib/authSession"
import { supabase } from "../lib/supabase"
import bcrypt from "bcryptjs"


export default function Masuk() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  })
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")

  const handleChange = (field) => (event) => {
    setFormData((prev) => ({ ...prev, [field]: event.target.value }))
  }

  const handleLogin = async (event) => {
    event.preventDefault()
    setErrorMessage("")
    setSuccessMessage("")

    const username = formData.username.trim()
    const password = formData.password

    if (!username || !password) {
      setErrorMessage("Username dan password wajib diisi.")
      return
    }

    setLoading(true)
    const { data, error } = await supabase
      .from("users")
      .select("id,username,email,password,phone")
      .eq("username", username)
      .maybeSingle()

    if (error) {
      setLoading(false)
      setErrorMessage(`Gagal login: ${error.message}`)
      return
    }

    const isMatch = data ? await bcrypt.compare(password, data.password) : false
    setLoading(false)

    if (!isMatch) {
      setErrorMessage("Username atau password salah.")
      return
    }

    setCurrentUser(data)
    setSuccessMessage("Login berhasil.")
    navigate("/event")
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-[#0F2A5F] to-[#1E4DB7]">
 
      <form className="bg-white w-[350px] p-6 rounded-2xl shadow-lg" onSubmit={handleLogin}>
        
        {/* Title */}
        <h1 className="text-2xl font-bold text-center text-[#0F2A5F]">
          Selamat Datang!
        </h1>
        <p className="text-sm text-gray-500 text-center mb-6">
          Masuk ke akun TiketMu kamu
        </p>

        {/* Username */}
        <div className="mb-3">
          <label className="text-sm text-gray-600">Username</label>
          <input
            type="text"
            value={formData.username}
            onChange={handleChange("username")}
            placeholder="Username kamu"
            className="w-full mt-1 p-2 rounded-lg bg-gray-100 outline-none"
            required
          />
        </div>
 
        {/* Password */}
        <div className="mb-3">
          <label className="text-sm text-gray-600">Password</label>
          <input
            type="password"
            value={formData.password}
            onChange={handleChange("password")}
            placeholder="Password kamu"
            className="w-full mt-1 p-2 rounded-lg bg-gray-100 outline-none"
            required
          />
        </div>

        {/* Lupa password */}
        <div className="text-right mb-4">
          <span className="text-sm text-blue-500 cursor-pointer">
            Lupa Password?
          </span>
        </div>

        {/* Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-[#0F2A5F] to-[#1E4DB7] text-white py-2 rounded-lg font-semibold disabled:opacity-60"
        >
          {loading ? "Memproses..." : "Masuk"}
        </button>

        {errorMessage ? <p className="mt-3 text-center text-sm text-red-600">{errorMessage}</p> : null}
        {successMessage ? <p className="mt-3 text-center text-sm text-green-600">{successMessage}</p> : null}

        {/* Register */}
        <p className="text-center text-sm text-gray-500 mt-4">
          Belum punya akun?{" "}
          <Link to="/daftar" className="text-blue-600 cursor-pointer font-semibold">
            Daftar gratis
          </Link>
        </p>
 
      </form>
    </div>
  )
}
