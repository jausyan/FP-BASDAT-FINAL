import { Link } from "react-router-dom"

export default function Navbar({ isLoggedIn = false, accountName = "" }) {
  return (
    <header className="w-full bg-[#0F2A5F]/70 text-white backdrop-blur-md">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="text-xl font-bold text-white">
          TicketMu
        </Link>

        <div className="flex items-center gap-6 text-sm font-medium text-white/90">
          <Link to="/" className="hover:text-yellow-300">
            Home Page
          </Link>
          <Link to="/admin" className="hover:text-yellow-300">
            Admin Panel
          </Link>
          <a href="#Contact" className="hover:text-yellow-300">
            Contact
          </a>

          {isLoggedIn ? (
            <div className="rounded-full bg-white/20 px-4 py-2 text-white">
              {accountName || "My Account"}
            </div>
          ) : (
            <Link
              to="/masuk"
              className="rounded-full border border-white/50 bg-white/10 px-4 py-2 text-white hover:bg-white/20"
            >
              Login
            </Link>
          )}
        </div>
      </nav>
    </header>
  )
}
