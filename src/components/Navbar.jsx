import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { clearCurrentUser, clearAdminUser } from "../lib/authSession"

export default function Navbar({ isLoggedIn = false, accountName = "", sticky = false }) {
  const navigate = useNavigate()
  const [showDropdown, setShowDropdown] = useState(false)

  const handleLogout = () => {
    clearCurrentUser()
    navigate("/masuk")
    // Memaksa reload agar state di parent component juga ter-reset jika diperlukan
    window.location.reload()
  }

  const handleAdminClick = () => {
    clearAdminUser()
    navigate("/admin")
  }

  return (
    <header className={`w-full bg-gradient-to-r from-[#0F2A5F] to-[#1E4DB7] text-white shadow-lg z-50 border-b border-white/10 ${sticky ? "sticky top-0" : "relative"}`}>
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="text-2xl font-extrabold text-white tracking-tight">
          Ticket<span className="text-[#F5B041]">Mu</span>
        </Link>

        <div className="flex items-center gap-8 text-sm font-bold text-white/90">
          <Link to="/" className="hover:text-[#F5B041] transition-all duration-300">
            Home Page
          </Link>
          <button 
            onClick={handleAdminClick}
            className="hover:text-[#F5B041] transition-all duration-300 cursor-pointer font-bold text-white/90"
          >
            Admin Panel
          </button>
          <a href="#Contact" className="hover:text-[#F5B041] transition-all duration-300">
            Contact
          </a>

          {isLoggedIn ? (
            <div className="relative">
              <button 
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-white border border-white/20 hover:bg-white/30 transition-all cursor-pointer font-bold"
              >
                <span>{accountName || "My Account"}</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" className={`transition-transform duration-300 ${showDropdown ? 'rotate-180' : ''}`}>
                  <path fillRule="evenodd" d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708z"/>
                </svg>
              </button>

              {showDropdown && (
                <div className="absolute right-0 mt-3 w-56 rounded-2xl bg-white text-slate-800 shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-top-3">
                  <div className="p-5 border-b border-slate-50 bg-slate-50/80">
                    <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest mb-1">Authenticated as</p>
                    <p className="text-sm font-extrabold text-[#0F2A5F] truncate">{accountName}</p>
                  </div>
                  <div className="p-2">
                    <Link to="/my-order" className="flex items-center px-4 py-3 text-sm font-bold hover:bg-blue-50 hover:text-[#0F2A5F] rounded-xl transition-all text-slate-700">
                      Pesanan Saya
                    </Link>
                    <button 
                      onClick={handleLogout}
                      className="flex items-center w-full px-4 py-3 text-sm font-extrabold text-red-500 hover:bg-red-50 rounded-xl transition-all"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/masuk"
              className="rounded-full bg-[#F5B041] px-8 py-2.5 text-[#0F2A5F] font-extrabold hover:bg-white hover:scale-105 transition-all shadow-xl shadow-black/20"
            >
              Login
            </Link>
          )}
        </div>
      </nav>
    </header>
  )
}
