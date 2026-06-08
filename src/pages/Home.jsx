import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card"
import { Badge } from "../components/ui/badge"
import { Button } from "../components/ui/button"
import { getCurrentUser } from "../lib/authSession"
import { supabase } from "../lib/supabase"
import Navbar from "../components/Navbar"

// === IMPORT GAMBAR LOKAL ===
import techExpoImg from "../assets/TechIndo.jpg"
import javaJazzImg from "../assets/javaa.jpeg"
import persibImg from "../assets/persib.jpg"
import sheilaImg from "../assets/sheila.jpg"

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value)
}

const getEventImage = (eventName) => {
  const nameLower = (eventName ?? "").toLowerCase()
  if (nameLower.includes("sheila") || nameLower.includes("on 7") || nameLower.includes("so7")) return sheilaImg
  if (nameLower.includes("tech") || nameLower.includes("expo") || nameLower.includes("inti")) return techExpoImg
  if (nameLower.includes("jazz") || nameLower.includes("java")) return javaJazzImg
  if (nameLower.includes("persib") || nameLower.includes("arema") || nameLower.includes("bola")) return persibImg
  return techExpoImg
}

function CountUp({ end, duration = 2000, suffix = "" }) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    let startTime = null
    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp
      const progress = Math.min((timestamp - startTime) / duration, 1)
      setCount(Math.floor(progress * end))
      if (progress < 1) {
        requestAnimationFrame(animate)
      }
    }
    requestAnimationFrame(animate)
  }, [end, duration])

  return (
    <span>
      {count}
      {suffix}
    </span>
  )
}

export default function Home() {
  const [events, setEvents] = useState([])
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser())

  useEffect(() => {
    const fetchOnGoingEvents = async () => {
      const { data, error } = await supabase
        .from("events")
        .select("id,name,category,location,event_date,tickets(id,price,available,ticket_type)")
        .order("event_date", { ascending: true })

      if (error) return

      const availableEvents = (data ?? []).filter((event) => {
        const tickets = event.tickets ?? []
        return tickets.some((ticket) => Number(ticket.available ?? 0) > 0)
      })

      setEvents(availableEvents.slice(0, 3))
    }

    fetchOnGoingEvents()
  }, [])

  useEffect(() => {
    const syncSession = () => {
      setCurrentUser(getCurrentUser())
    }

    window.addEventListener("focus", syncSession)
    return () => window.removeEventListener("focus", syncSession)
  }, [])

  return (
    <div className="w-full min-h-screen">
      <Navbar isLoggedIn={Boolean(currentUser?.id)} accountName={currentUser?.username ?? ""} sticky />

      {/* HERO */}
      <section className="w-full bg-gradient-to-r from-[#0F2A5F] to-[#1E4DB7] text-white py-20">
        <div className="w-full flex flex-col md:flex-row justify-between items-center px-6 md:px-16 lg:px-24 gap-10">

          {/* LEFT */}
          <div className="w-full md:max-w-xl flex flex-col items-center md:items-start text-center md:text-left">
            <p className="text-sm mb-2 text-blue-200">
              The Way to Your Best Experience
            </p>

            <h1 className="text-5xl font-bold leading-tight">
              Only on <span className="text-yellow-400">TicketMu</span><br />
              Ticketing Made Simple
            </h1>

            <p className="mt-4 text-blue-200">
              Konser spektakuler hingga pameran seni, acara olahraga, dan festival budaya — semua tiket tersedia di TiketMu dengan proses yang mudah dan pengembalian dana yang transparan..
            </p>

            <div className="mt-6 flex flex-col md:flex-row gap-4 items-center justify-center w-full md:w-auto">
              <Link to="/event">
              <button className="bg-[rgb(245,176,65)] text-black px-8 py-3 rounded-lg font-semibold hover:opacity-90 w-48">
                Cari Event
              </button>
              </Link>
              
              <Link to="/masuk">
              <button className="bg-white text-black px-8 py-3 rounded-lg font-semibold border border-white hover:opacity-90 w-48">
                Daftar Gratis
              </button>
              </Link>
            </div>
          </div>

          {/* RIGHT CARD */}
          <div className="hidden md:flex flex-col space-y-4 items-end">
            <div className="bg-white/10 backdrop-blur-md p-11 rounded-xl border border-white/20 min-w-[260px]">
              <p className="font-semibold">Indonesia Tech Expo 2026</p>
              <p className="text-sm text-blue-200">12 Mei 2026</p>
            </div>

            <div className="flex gap-3">
              <div className="bg-white/10 p-3 rounded-xl min-w-[120px] text-center">
                <p className="text-sm">Java Jazz Festival</p>
              </div>
              <div className="bg-white/10 p-3 rounded-xl min-w-[120px] text-center">
                <p className="text-sm">Persib vs Arema</p>
              </div>
            </div>
          </div>
        </div>

        {/* STATS */}
        <div className="bg-white/5 backdrop-blur-md rounded-xl py-6 mt-10 grid grid-cols-2 md:grid-cols-4 text-center mx-6 md:mx-16 lg:mx-24">
          <div>
            <p className="text-yellow-400 text-xl font-bold">
              <CountUp end={24} suffix="M+" />
            </p>
            <p className="text-blue-200">Tiket Terjual</p>
          </div>
          <div>
            <p className="text-yellow-400 text-xl font-bold">
              <CountUp end={1200} suffix="+" />
            </p>
            <p className="text-blue-200">Event Aktif</p>
          </div>
          <div>
            <p className="text-yellow-400 text-xl font-bold">
              <CountUp end={98} suffix="%" />
            </p>
            <p className="text-blue-200">Kepuasan</p>
          </div>
          <div>
            <p className="text-yellow-400 text-xl font-bold">
              <CountUp end={34} />
            </p>
            <p className="text-blue-200">Kota</p>
          </div>
        </div>
      </section>

      {/* ON GOING EVENT */}
      <section className="py-12">
        <h2 className="mb-6 text-center text-2xl font-bold text-white-800">On Going Event</h2>

        <div className="mx-auto grid max-w-6xl gap-6 px-6 md:grid-cols-3">
          {events.map((event) => {
            const tickets = event.tickets ?? []
            const totalAvailable = tickets.reduce((sum, ticket) => sum + Number(ticket.available ?? 0), 0)
            const minPrice =
              tickets.length > 0 ? Math.min(...tickets.map((ticket) => Number(ticket.price ?? 0))) : 0

            return (
              <Card key={event.id} className="overflow-hidden hover:shadow-md transition duration-300 flex flex-col justify-between border border-slate-100 bg-white">
                <div>
                  <div className="h-44 w-full overflow-hidden bg-slate-200">
                    <img src={getEventImage(event.name)} alt={event.name} className="w-full h-full object-cover" />
                  </div>
                  <CardHeader className="space-y-1.5 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge className="bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-50 font-medium px-2.5 py-0.5 rounded-md">{event.category}</Badge>
                      <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">{event.location}</span>
                    </div>
                    <CardTitle className="text-xl font-bold text-slate-800 line-clamp-1 pt-1">{event.name}</CardTitle>
                    <CardDescription className="text-sm font-semibold text-amber-600">
                      {minPrice > 0 ? `Mulai dari ${formatRupiah(minPrice)}` : "Harga belum tersedia"}
                    </CardDescription>
                    <p className="text-xs font-medium text-slate-500 pt-0.5">Tersedia: <span className="text-slate-700 font-bold">{totalAvailable}</span> tiket</p>
                  </CardHeader>
                </div>
                <CardContent className="p-5 pt-0">
                  <Link to={currentUser?.id ? `/ticket-registration?eventId=${event.id}` : "/masuk"}>
                    <Button 
                      className={`w-full font-semibold transition ${
                        totalAvailable <= 0 ? "bg-slate-300 text-slate-500" : "bg-[#F5B041] text-black hover:bg-[#e09e34]"
                      }`} 
                      disabled={totalAvailable <= 0}
                    >
                      {totalAvailable <= 0 ? "Tiket Habis" : "Pesanan"}
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div className="text-center mt-10">
          <Link to="/event">
          <button className="bg-[#F5B041] text-black px-8 py-3 rounded-full shadow-lg font-bold hover:scale-105 transition">
            Lihat Semua Event →
          </button>
          </Link>
        </div>
      </section>

      {/* Footer Contact Section */}
      <footer className="bg-slate-900 py-10 mt-16">
        <div className="mx-auto max-w-4xl px-6 flex flex-col md:flex-row items-center md:justify-between gap-6">
          <div className="text-center md:text-left">
            <h3 className="text-2xl font-bold text-white mb-2">Contact Us</h3>
            <p className="text-blue-200 text-lg">We'd love to hear from you!</p>
          </div>
          <div className="flex flex-col items-center md:items-end gap-2">
            <a href="mailto:hello@ticketmu.com" className="text-lg text-[#F5B041] font-semibold hover:underline">admin-cs@ticketmu.com</a>
            <div className="flex gap-4 mt-2">
              <a href="https://instagram.com/ticketmu" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-[#F5B041] text-blue-200 transition">
                <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect width="20" height="20" x="2" y="2" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
              </a>
              <a href="https://wa.me/6281234567890" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="hover:text-[#F5B041] text-blue-200 transition">
                <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M20.52 3.48A12 12 0 1 0 4.5 19.5l-1.32 4.84a1 1 0 0 0 1.22 1.22l4.84-1.32A12 12 0 0 0 20.52 3.48z"/><path d="M16.24 7.76a5.5 5.5 0 0 1-7.78 7.78l-1.06-1.06a1 1 0 0 1 0-1.42l1.06-1.06a1 1 0 0 1 1.42 0l1.06 1.06a1 1 0 0 1 0 1.42l-1.06 1.06"/></svg>
              </a>
            </div>
          </div>
        </div>
        <div className="mt-8 text-center text-blue-400 text-sm">&copy; {new Date().getFullYear()} TicketMu. All rights reserved. Any illegal activities carried out on this site will be punished in accordance with applicable regulations.  </div>
      </footer>

    </div>
  )
}
