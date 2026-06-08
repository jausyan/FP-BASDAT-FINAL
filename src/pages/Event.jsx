import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Badge } from "../components/ui/badge"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card"
import { Input } from "../components/ui/input"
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

function formatDateTime(value) {
  if (!value) return "-"
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}

export default function Event() {
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState("")
  const [activeCategory, setActiveCategory] = useState("Semua")
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState("")
  const [currentUser] = useState(() => getCurrentUser())

  // State untuk pesanan
  const [myOrders, setMyOrders] = useState([])
  const [loadingOrders, setLoadingOrders] = useState(false)
  
  // State baru untuk kontrol tombol "Selengkapnya"
  const [isExpanded, setIsExpanded] = useState(false)

  useEffect(() => {
    const fetchEvents = async () => {
      setLoading(true)
      setErrorMessage("")
      const { data, error } = await supabase
        .from("events")
        .select("id,name,category,location,event_date,tickets(id,price,available,ticket_type)")
        .order("event_date", { ascending: true })

      setLoading(false)
      if (error) {
        setErrorMessage(error.message)
        return
      }
      setEvents(data ?? [])
    }

    fetchEvents()
  }, [])

  useEffect(() => {
    const fetchMyOrders = async () => {
      if (!currentUser?.id) return
      setLoadingOrders(true)
      
      const { data, error } = await supabase
        .from("orders")
        .select(
          `id,order_date,total_amount,status,
           order_details(id,quantity,price,subtotal,tickets(id,ticket_type,events(id,name,event_date,location))),
           cancellations(id,approval_status)`
        )
        .eq("user_id", currentUser.id)
        .order("order_date", { ascending: false }) // Urutkan yang terbaru paling atas

      setLoadingOrders(false)
      if (!error && data) {
        setMyOrders(data)
      }
    }

    fetchMyOrders()
  }, [currentUser])

  const categories = useMemo(() => {
    const dynamic = Array.from(new Set(events.map((event) => event.category).filter(Boolean)))
    return ["Semua", ...dynamic]
  }, [events])

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const inCategory = activeCategory === "Semua" || event.category === activeCategory
      const inKeyword = [event.name, event.location, event.category]
        .join(" ")
        .toLowerCase()
        .includes(keyword.toLowerCase())

      return inCategory && inKeyword
    })
  }, [activeCategory, keyword, events])

  const getEventImage = (eventName) => {
    const nameLower = (eventName ?? "").toLowerCase()
    if (nameLower.includes("sheila") || nameLower.includes("on 7") || nameLower.includes("so7")) return sheilaImg
    if (nameLower.includes("tech") || nameLower.includes("expo") || nameLower.includes("inti")) return techExpoImg
    if (nameLower.includes("jazz") || nameLower.includes("java")) return javaJazzImg
    if (nameLower.includes("persib") || nameLower.includes("arema") || nameLower.includes("bola")) return persibImg
    return techExpoImg
  }

  // Logika memotong array orderan: kalau true tampilin semua, kalau false tampilin 3 aja
  const displayedOrders = isExpanded ? myOrders : myOrders.slice(0, 3)

  return (
    <div className="w-full min-h-screen bg-slate-50">
      <Navbar isLoggedIn={Boolean(currentUser?.id)} accountName={currentUser?.username ?? ""} sticky />

      {/* HERO BANNER */}
      <section className="w-full bg-gradient-to-r from-[#0F2A5F] to-[#1E4DB7] text-white py-16 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-10">
          <div className="flex-1 text-center md:text-left">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Discover <span className="text-[#F5B041]">Events</span>
            </h1>
            <p className="text-blue-200 text-lg max-w-2xl">
              From spectacular concerts to art exhibitions, sporting events, and cultural festivals — find your best experience only on TicketMu.
            </p>
          </div>
          <div className="hidden md:block">
             <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-3 h-3 rounded-full bg-[#F5B041]" />
                  <p className="text-sm font-semibold">Live Events</p>
                </div>
                <p className="text-2xl font-bold">24M+</p>
                <p className="text-xs text-blue-200">Tickets Sold Worldwide</p>
             </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-10 px-6 py-12 text-left">
        
        {/* SEARCH & FILTER */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4 items-center -mt-20 relative z-10">
          <div className="relative flex-1 w-full">
            <svg xmlns="http://www.w3.org/2000/svg" className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <Input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Cari event, artis, kategori, atau kota..."
              className="pl-10 h-12 rounded-xl border-slate-200 focus:ring-[#F5B041] focus:border-[#F5B041]"
            />
          </div>
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setActiveCategory(item)}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                  item === activeCategory 
                  ? "bg-[#0F2A5F] text-white shadow-md shadow-blue-900/20" 
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* LIST CARD EVENT */}
        <section>
          <div className="flex justify-between items-end mb-8">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Featured Events</h2>
              <p className="text-slate-500 text-sm">Discover trending events happening now</p>
            </div>
            <div className="text-sm font-bold text-[#0F2A5F]">
              Showing {filteredEvents.length} results
            </div>
          </div>

          {loading ? (
             <div className="flex justify-center py-20">
               <p className="text-slate-400 animate-pulse font-medium">Memuat event menarik untukmu...</p>
             </div>
          ) : filteredEvents.length === 0 ? (
             <div className="bg-white p-12 rounded-2xl text-center border border-dashed border-slate-200">
                <p className="text-slate-500 font-medium">Maaf, event yang kamu cari belum tersedia.</p>
                <button onClick={() => {setKeyword(""); setActiveCategory("Semua")}} className="mt-4 text-[#0F2A5F] font-bold hover:underline">Reset Pencarian</button>
             </div>
          ) : (
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {filteredEvents.map((event) => {
                const tickets = event.tickets ?? []
                const totalAvailable = tickets.reduce((sum, ticket) => sum + Number(ticket.available ?? 0), 0)
                const minPrice =
                  tickets.length > 0 ? Math.min(...tickets.map((ticket) => Number(ticket.price ?? 0))) : 0

                return (
                  <Card key={event.id} className="overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col justify-between border-none shadow-md group">
                    <div>
                      <div className="h-52 w-full overflow-hidden relative">
                        <img src={getEventImage(event.name)} alt={event.name} className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
                        <div className="absolute top-4 left-4">
                          <Badge className="bg-[#0F2A5F] text-white border-none px-3 py-1 rounded-lg font-bold shadow-lg">{event.category}</Badge>
                        </div>
                      </div>
                      <CardHeader className="space-y-2 p-6">
                        <div className="flex items-center gap-2 text-[#F5B041] font-bold text-xs uppercase tracking-wider">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                          {event.location}
                        </div>
                        <CardTitle className="text-xl font-extrabold text-[#0F2A5F] line-clamp-2 leading-tight">{event.name}</CardTitle>
                        <CardDescription className="text-sm font-bold text-slate-400">
                          Starts from <span className="text-[#0F2A5F]">{minPrice > 0 ? formatRupiah(minPrice) : "Price not available"}</span>
                        </CardDescription>
                      </CardHeader>
                    </div>
                    <CardContent className="p-6 pt-0 flex items-center justify-between">
                      <div className="text-xs font-bold text-slate-400">
                        {totalAvailable} tickets left
                      </div>
                      <Link to={currentUser?.id ? `/ticket-registration?eventId=${event.id}` : "/masuk"}>
                        <Button 
                          className={`rounded-xl px-6 font-extrabold transition-all shadow-md ${
                            totalAvailable <= 0 
                            ? "bg-slate-200 text-slate-400" 
                            : "bg-[#F5B041] text-[#0F2A5F] hover:bg-[#0F2A5F] hover:text-white hover:scale-105"
                          }`} 
                          disabled={totalAvailable <= 0}
                        >
                          {totalAvailable <= 0 ? "Sold Out" : "Book Now"}
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </section>

        {/* SECTION LIST PESANAN */}
        <section className="pt-10 border-t border-slate-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#F5B041]/10 flex items-center justify-center text-[#F5B041]">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
            <h2 className="text-2xl font-extrabold text-[#0F2A5F]">My Active Orders</h2>
          </div>

          {!currentUser?.id ? (
            <div className="bg-white p-8 rounded-2xl text-center border border-slate-200 shadow-sm">
              <p className="text-slate-500 font-bold mb-4">Log in to view your orders and manage cancellations.</p>
              <Link to="/masuk">
                <Button className="bg-[#0F2A5F] text-white px-8 py-2 rounded-xl font-bold hover:bg-[#F5B041] hover:text-[#0F2A5F] transition-all">
                  Login Now
                </Button>
              </Link>
            </div>
          ) : loadingOrders ? (
            <div className="text-center py-10">
               <p className="text-slate-400 animate-pulse font-bold">Syncing your orders...</p>
            </div>
          ) : myOrders.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl text-center border border-dashed border-slate-200">
              <p className="text-slate-400 font-bold mb-2">No active orders yet.</p>
              <p className="text-xs text-slate-300">Once you book an event, it will appear here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {displayedOrders.map((order) => {
                const firstDetail = order.order_details?.[0]
                const eventInfo = firstDetail?.tickets?.events
                const cancellation = Array.isArray(order.cancellations) ? order.cancellations[0] : order.cancellations

                return (
                  <Card key={order.id} className="border-none shadow-md overflow-hidden bg-white p-6 flex flex-col sm:flex-row items-center justify-between gap-6 transition duration-300 hover:translate-x-1 border-l-4 border-l-[#F5B041]">
                    <div className="flex-1 text-left w-full sm:w-auto">
                      <div className="flex flex-wrap items-center justify-start gap-3 mb-2">
                        <h3 className="text-lg font-extrabold text-[#0F2A5F]">{eventInfo?.name ?? "Unknown Event"}</h3>
                        <Badge className={`px-2 py-0.5 rounded-md font-bold text-[10px] uppercase ${
                          order.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {order.status}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
                        <p className="text-xs font-bold text-slate-400 flex items-center gap-1">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          {formatDateTime(order.order_date)}
                        </p>
                        <p className="text-xs font-bold text-slate-400 flex items-center gap-1">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                          </svg>
                          {firstDetail?.quantity}x {firstDetail?.tickets?.ticket_type}
                        </p>
                      </div>
                    </div>

                    <div className="w-full sm:w-auto flex flex-col items-end gap-2">
                      <p className="text-xl font-extrabold text-[#0F2A5F]">{formatRupiah(Number(order.total_amount))}</p>
                      {cancellation ? (
                        <Badge className={`px-4 py-1.5 rounded-full text-[10px] font-extrabold uppercase shadow-sm ${
                          cancellation.approval_status === "approved" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                        }`}>
                          {cancellation.approval_status === "pending" ? "Cancellation Pending" : "Ticket Cancelled"}
                        </Badge>
                      ) : (
                        <button
                          onClick={() => navigate(`/my-order?orderId=${order.id}`)}
                          className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-5 py-2 rounded-xl font-extrabold text-xs transition-all border border-red-100 shadow-sm"
                        >
                          Cancel Ticket
                        </button>
                      )}
                    </div>
                  </Card>
                )
              })}

              {myOrders.length > 3 && (
                <div className="text-center pt-4">
                  <button
                    type="button"
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="inline-flex items-center gap-2 text-sm font-extrabold text-[#0F2A5F] hover:text-[#F5B041] transition-all bg-white px-6 py-2 rounded-full border border-slate-100 shadow-sm"
                  >
                    {isExpanded ? "Show Less" : "View All Orders"}
                    <span className={`transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>⬇</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* FOOTER */}
      <footer className="bg-slate-900 py-12 mt-20">
        <div className="mx-auto max-w-4xl px-6 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="text-center md:text-left">
            <h3 className="text-3xl font-extrabold text-white mb-2">Ticket<span className="text-[#F5B041]">Mu</span></h3>
            <p className="text-blue-200/60 font-bold">The Way to Your Best Experience</p>
          </div>
          <div className="flex flex-col items-center md:items-end gap-3">
             <p className="text-xs font-bold text-blue-200/40 uppercase tracking-widest">Support</p>
             <a href="mailto:hello@ticketmu.com" className="text-xl text-[#F5B041] font-extrabold hover:underline transition-all">admin-cs@ticketmu.com</a>
          </div>
        </div>
        <div className="mt-12 text-center text-blue-200/20 text-xs font-bold">&copy; {new Date().getFullYear()} TicketMu. All rights reserved. Any illegal activities carried out on this site will be punished in accordance with applicable regulations.</div>
      </footer>
    </div>
  )
}
