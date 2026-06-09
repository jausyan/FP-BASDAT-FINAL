import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { setCurrentUser } from "../lib/authSession"
import { supabase } from "../lib/supabase"
import bcrypt from "bcryptjs"

export default function Daftar() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  })
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")

  const handleChange = (field) => (event) => {
    setFormData((prev) => ({ ...prev, [field]: event.target.value }))
  }

  const handleRegister = async (event) => {
    event.preventDefault()
    setErrorMessage("")
    setSuccessMessage("")

    const username = formData.username.trim()
    const name = formData.name.trim()
    const phone = formData.phone.trim()
    const email = formData.email.trim().toLowerCase()
    const password = formData.password
    const confirmPassword = formData.confirmPassword

    if (!name || !phone || !username || !email || !password) {
      setErrorMessage("NAMA NOMER HP USERNAME EMAIL DAN PASSWORD WAJIB DIISI.")
      return
    }

    if (phone.length > 20) {
      setErrorMessage("NOMER HP MAKSIMAL 20 KARAKTER.")
      return
    }

    if (password.length < 6) {
      setErrorMessage("PASSWORD MINIMAL 6 KARAKTER.")
      return
    }

    if (password !== confirmPassword) {
      setErrorMessage("PASSWORD TIDAK COCOK")
      return
    }

    setLoading(true)
    const passwordHash = await bcrypt.hash(password, 10)
    const { data, error } = await supabase
      .from("users")
      .insert({
        name,
        phone,
        username,
        email,
        password: passwordHash,
      })
      .select("id,name,username,email,phone")
      .single()
    setLoading(false)

    if (error) {
      if (error.code === "23505") {
        setErrorMessage("USERNAME ATAU EMAIL SUDAH DIGUNAKAN.")
        return
      }

      setErrorMessage(`GAGAL DAFTAR: ${error.message}`)
      return
    }

    setCurrentUser(data)
    setSuccessMessage("REGISTRASI BERHASIL! MENGALIH KE HALAMAN EVENT...")
    navigate("/event")
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-[#0F2A5F] to-[#1E4DB7]">
      <form className="bg-white w-[380px] p-8 rounded-2xl shadow-xl" onSubmit={handleRegister}>
        
        {/* Title */}
        <h1 className="text-2xl font-bold text-center text-[#0F2A5F] mb-6">
          Buat Akun Baru
        </h1>
 
        {/* Username */}
        <div className="mb-3">
          <label className="text-sm text-gray-600">Nama Lengkap</label>
          <input
            type="text"
            value={formData.name}
            onChange={handleChange("name")}
            placeholder="Masukkan nama lengkap"
            className="w-full mt-1 p-2 rounded-lg bg-gray-100 outline-none"
            required
          />
        </div>

        <div className="mb-3">
          <label className="text-sm text-gray-600">Nomor HP</label>
          <input
            type="text"
            value={formData.phone}
            onChange={handleChange("phone")}
            placeholder="08xxxxxxxxxx"
            className="w-full mt-1 p-2 rounded-lg bg-gray-100 outline-none"
            maxLength={20}
            required
          />
        </div>

        <div className="mb-3">
          <label className="text-sm text-gray-600">Username</label>
          <input
            type="text"
            value={formData.username}
            onChange={handleChange("username")}
            placeholder="Masukkan username"
            className="w-full mt-1 p-2 rounded-lg bg-gray-100 outline-none"
            required
          />
        </div>
 
        {/* Email */}
        <div className="mb-3">
          <label className="text-sm text-gray-600">Email</label>
          <input
            type="email"
            value={formData.email}
            onChange={handleChange("email")}
            placeholder="Masukkan email"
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
            placeholder="Masukkan password"
            className="w-full mt-1 p-2 rounded-lg bg-gray-100 outline-none"
            minLength={6}
            required
          />
        </div>
 
        {/* Konfirmasi */}
        <div className="mb-4">
          <label className="text-sm text-gray-600">Konfirmasi Password</label>
          <input
            type="password"
            value={formData.confirmPassword}
            onChange={handleChange("confirmPassword")}
            placeholder="Ulangi password"
            className="w-full mt-1 p-2 rounded-lg bg-gray-100 outline-none"
            required
          />
        </div>
 
        {/* Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-[#0F2A5F] to-[#1E4DB7] text-white py-2 rounded-lg font-semibold disabled:opacity-60"
        >
          {loading ? "Mendaftar..." : "Daftar"}
        </button>

        {errorMessage ? <p className="mt-3 text-center text-sm text-red-600">{errorMessage}</p> : null}
        {successMessage ? <p className="mt-3 text-center text-sm text-green-600">{successMessage}</p> : null}
 
        {/* Login */}
        <p className="text-center text-sm text-gray-500 mt-4">
          Sudah punya akun?{" "}
          <Link to="/masuk" className="text-blue-600 cursor-pointer font-semibold">
            Masuk
          </Link>
        </p>

      </form>
    </div>
  )
}
