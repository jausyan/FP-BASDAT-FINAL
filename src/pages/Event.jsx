import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Badge } from "../components/ui/badge"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card"
import { Input } from "../components/ui/input"
import { getCurrentUser } from "../lib/authSession"
import { supabase } from "../lib/supabase"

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
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-6xl space-y-6 text-left">
        
        {/* HERO BANNER */}
        <section className="rounded-2xl bg-gradient-to-r from-[#0F2A5F] to-[#1E4DB7] p-8 text-white shadow-lg relative overflow-hidden">
          <div className="absolute right-0 top-0 w-32 h-32 bg-yellow-400/10 rounded-full blur-2xl pointer-events-none" />
          <h1 className="mb-2 text-3xl font-bold text-white md:text-4xl">
            Jelajahi Semua <span className="text-yellow-400">Event</span>
          </h1>
          <p className="max-w-2xl text-sm text-blue-100 md:text-base">
            Menampilkan event langsung dari database Supabase dan hanya event dengan tiket tersedia yang bisa dipesan.
          </p>
        </section>

        {/* SEARCH & FILTER */}
        <Card className="border-none shadow-sm">
          <CardContent className="space-y-4 p-5 md:p-6">
            <Input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Cari event, artis, kategori, atau kota..."
              className="focus-visible:ring-blue-600"
            />
            <div className="flex flex-wrap gap-2">
              {categories.map((item) => (
                <Button
                  key={item}
                  type="button"
                  variant={item === activeCategory ? "default" : "secondary"}
                  size="sm"
                  onClick={() => setActiveCategory(item)}
                  className={item === activeCategory ? "bg-[#1E4DB7] hover:bg-[#0F2A5F] text-white" : "bg-slate-200/70 text-slate-700 hover:bg-slate-200"}
                >
                  {item}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* LIST CARD EVENT (ATAS) */}
        <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((event) => {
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
        </section>

        {/* SECTION LIST PESANAN KOTAK PANJANG (BAWAH) */}
        <section className="pt-6 space-y-4">
          <h2 className="text-2xl font-bold text-slate-800">My Order</h2>

          {!currentUser?.id ? (
            <Card className="border border-slate-200">
              <CardContent className="p-6 text-center text-slate-500 font-medium">
                Silakan login untuk melihat pesanan dan melakukan pembatalan.
              </CardContent>
            </Card>
          ) : loadingOrders ? (
            <div className="text-center text-sm text-slate-500">Memuat riwayat tiket...</div>
          ) : myOrders.length === 0 ? (
            <Card className="border border-slate-200">
              <CardContent className="p-6 text-center text-slate-500 font-medium">
                Kamu belum memiliki pesanan tiket aktif.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {/* Iterasi array yang sudah difilter/dipotong */}
              {displayedOrders.map((order) => {
                const firstDetail = order.order_details?.[0]
                const eventInfo = firstDetail?.tickets?.events
                const cancellation = Array.isArray(order.cancellations) ? order.cancellations[0] : order.cancellations

                return (
                  <Card key={order.id} className="border border-slate-200 shadow-sm overflow-hidden bg-white p-5 flex flex-col sm:flex-row items-center justify-between gap-4 transition duration-200">
                    
                    {/* SISI KIRI: DETAIL INFORMASI TIKET */}
                    <div className="flex-1 text-left w-full sm:w-auto">
                      <div className="flex flex-wrap items-center justify-start gap-2 mb-1">
                        <h3 className="text-lg font-bold text-slate-800">{eventInfo?.name ?? "Event Tidak Diketahui"}</h3>
                        <Badge className="bg-blue-50 text-blue-700 border border-blue-200 capitalize">
                          {order.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500">
                        Tanggal order: {formatDateTime(order.order_date)} • Total: <span className="font-bold text-slate-700">{formatRupiah(Number(order.total_amount))}</span>
                      </p>
                      <p className="text-xs font-semibold text-slate-600 mt-1">
                        Tiket: <span className="text-blue-700 font-bold">{firstDetail?.tickets?.ticket_type ?? "Regular"}</span> • Qty: {firstDetail?.quantity ?? 0} Tiket • Lokasi: {eventInfo?.location ?? "-"}
                      </p>
                    </div>

                    {/* SISI KANAN: TOMBOL AJUKAN PEMBATALAN MERAH */}
                    <div className="w-full sm:w-auto flex-shrink-0 text-right">
                      {cancellation ? (
                        <Badge className={`px-3 py-1 text-xs font-bold uppercase ${
                          cancellation.approval_status === "approved" ? "bg-green-100 text-green-700 border border-green-300" : "bg-amber-100 text-amber-700 border border-amber-300"
                        }`}>
                          Status Cancel: {cancellation.approval_status}
                        </Badge>
                      ) : (
                        <Button
                          type="button"
                          onClick={() => navigate(`/my-order?orderId=${order.id}`)}
                          className="bg-red-500 hover:bg-red-600 text-white font-bold text-sm px-5 py-2.5 transition w-full sm:w-auto"
                        >
                          Ajukan Pembatalan
                        </Button>
                      )}
                    </div>

                  </Card>
                )
              })}

              {/* BUTTON SELENGKAPNYA MINIMALIS (Hanya muncul jika tiket user > 3) */}
              {myOrders.length > 3 && (
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#1E4DB7] transition duration-200 focus:outline-none bg-slate-100/60 hover:bg-slate-100 px-4 py-1.5 rounded-full border border-slate-200"
                  >
                    {isExpanded ? (
                      <>
                        Sembunyikan Pesanan <span className="text-sm">⬆</span>
                      </>
                    ) : (
                      <>
                        Selengkapnya <span className="text-sm">⬇</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

      </div>
    </div>
  )
}