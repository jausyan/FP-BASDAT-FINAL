import { useEffect, useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { Textarea } from "../components/ui/textarea"
import { getCurrentUser, setCurrentUser } from "../lib/authSession"
import { supabase } from "../lib/supabase"

const initialForm = {
  username: "",
  email: "",
  phone: "",
  ticketId: "",
  ticketQty: "1",
  notes: "",
}

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value)
}

export default function TicketRegistration() {
  const [searchParams] = useSearchParams()
  const selectedEventId = useMemo(() => searchParams.get("eventId"), [searchParams])

  const [formData, setFormData] = useState(initialForm)
  const [eventData, setEventData] = useState(null)
  const [availableTickets, setAvailableTickets] = useState([])
  const [loadingPage, setLoadingPage] = useState(true)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")
  const [currentUser, setLocalCurrentUser] = useState(() => getCurrentUser())

  useEffect(() => {
    const fetchEvent = async () => {
      if (!selectedEventId) {
        setLoadingPage(false)
        setErrorMessage("Event tidak valid.")
        return
      }

      setLoadingPage(true)
      setErrorMessage("")

      const [{ data: event, error: eventError }, { data: tickets, error: ticketsError }] = await Promise.all([
        supabase.from("events").select("id,name,category,location,event_date").eq("id", selectedEventId).maybeSingle(),
        supabase
          .from("tickets")
          .select("id,ticket_type,price,available")
          .eq("event_id", selectedEventId)
          .gt("available", 0)
          .order("price", { ascending: true }),
      ])

      setLoadingPage(false)

      if (eventError) {
        setErrorMessage(eventError.message)
        return
      }

      if (ticketsError) {
        setErrorMessage(ticketsError.message)
        return
      }

      if (!event) {
        setErrorMessage("Event tidak ditemukan.")
        return
      }

      setEventData(event)
      setAvailableTickets(tickets ?? [])

      if ((tickets ?? []).length > 0) {
        setFormData((prev) => ({ ...prev, ticketId: tickets[0].id }))
      }
    }

    fetchEvent()
  }, [selectedEventId])

  useEffect(() => {
    const syncUser = async () => {
      if (!currentUser?.id) {
        setErrorMessage("Silakan login dulu sebelum pesan tiket.")
        return
      }

      const { data, error } = await supabase
        .from("users")
        .select("id,username,email,phone")
        .eq("id", currentUser.id)
        .maybeSingle()

      if (error) {
        setErrorMessage(`Gagal membaca data user: ${error.message}`)
        return
      }

      if (!data) {
        setErrorMessage("Akun tidak ditemukan. Silakan login ulang.")
        return
      }

      setCurrentUser(data)
      setLocalCurrentUser(data)
      setFormData((prev) => ({
        ...prev,
        username: data.username ?? "",
        email: data.email ?? "",
        phone: data.phone ?? "",
      }))
    }

    syncUser()
  }, [currentUser?.id])

  const handleChange = (field) => (event) => {
    setFormData((prev) => ({ ...prev, [field]: event.target.value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage("")
    setSuccessMessage("")
    setLoading(true)

    const selectedTicket = availableTickets.find((ticket) => ticket.id === formData.ticketId)
    const quantity = Number(formData.ticketQty)
    const sanitizedUsername = formData.username.trim()
    const sanitizedEmail = formData.email.trim().toLowerCase()
    const sanitizedPhone = formData.phone.trim()

    if (!selectedTicket || quantity <= 0 || quantity > Number(selectedTicket.available)) {
      setLoading(false)
      setErrorMessage("Jumlah tiket tidak valid atau melebihi stok yang tersedia.")
      return
    }

    if (!currentUser?.id || !sanitizedUsername || !sanitizedEmail || !sanitizedPhone) {
      setLoading(false)
      setErrorMessage("Silakan login dan pastikan username, email, serta nomor HP tersedia.")
      return
    }

    if (sanitizedPhone.length > 20) {
      setLoading(false)
      setErrorMessage("Nomor HP maksimal 20 karakter.")
      return
    }

    const { error: userUpdateError } = await supabase
      .from("users")
      .update({
        username: sanitizedUsername,
        email: sanitizedEmail,
        phone: sanitizedPhone,
      })
      .eq("id", currentUser.id)

    if (userUpdateError) {
      setLoading(false)
      setErrorMessage(`Gagal memperbarui profil user: ${userUpdateError.message}`)
      return
    }

    const updatedUser = { ...currentUser, username: sanitizedUsername, email: sanitizedEmail, phone: sanitizedPhone }
    setCurrentUser(updatedUser)
    setLocalCurrentUser(updatedUser)

    const totalAmount = Number(selectedTicket.price) * quantity

    const { data: orderData, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: currentUser.id,
        total_amount: totalAmount,
        payment_method: "web-form",
      })
      .select("id")
      .single()

    if (orderError) {
      setLoading(false)
      setErrorMessage(
        `Gagal membuat order: ${orderError.message}${orderError.details ? ` (${orderError.details})` : ""}`,
      )
      return
    }

    const { error: detailError } = await supabase.from("order_details").insert({
      order_id: orderData.id,
      ticket_id: selectedTicket.id,
      quantity,
      price: Number(selectedTicket.price),
      subtotal: totalAmount,
    })

    if (detailError) {
      setLoading(false)
      setErrorMessage(`Gagal membuat detail order: ${detailError.message}`)
      return
    }

    const { error: stockError } = await supabase
      .from("tickets")
      .update({ available: Number(selectedTicket.available) - quantity })
      .eq("id", selectedTicket.id)

    setLoading(false)

    if (stockError) {
      setErrorMessage(`Gagal update stok tiket: ${stockError.message}`)
      return
    }

    setSuccessMessage("Registrasi berhasil. Pesanan kamu sudah tercatat.")
    setFormData((prev) => ({
      ...initialForm,
      username: prev.username,
      email: prev.email,
      phone: prev.phone,
    }))

    const refreshedTickets = availableTickets
      .map((ticket) =>
        ticket.id === selectedTicket.id
          ? { ...ticket, available: Number(ticket.available) - quantity }
          : ticket,
      )
      .filter((ticket) => Number(ticket.available) > 0)
    setAvailableTickets(refreshedTickets)
    if (refreshedTickets.length > 0) {
      setFormData((prev) => ({ ...prev, ticketId: refreshedTickets[0].id }))
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-2xl">
        <Card>
          <CardHeader className="space-y-2">
            <CardTitle>Form Registrasi Tiket</CardTitle>
            <CardDescription>
              Event: <strong>{eventData?.name ?? "-"}</strong>
            </CardDescription>
          </CardHeader>

          <CardContent>
            {loadingPage ? <p className="mb-4 text-sm text-slate-500">Memuat data event...</p> : null}
            {!currentUser?.id ? (
              <p className="mb-4 rounded-md bg-amber-50 p-3 text-sm text-amber-700">
                Kamu belum login. Silakan masuk dulu sebelum melakukan pemesanan.
              </p>
            ) : null}

            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  value={formData.username}
                  onChange={handleChange("username")}
                  placeholder="Username"
                  readOnly
                  disabled
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange("email")}
                  placeholder="nama@email.com"
                  readOnly
                  disabled
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Nomor HP</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={handleChange("phone")}
                  placeholder="08xxxxxxxxxx"
                  maxLength={20}
                  required
                  disabled={!currentUser?.id}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="ticketId">Jenis Tiket</Label>
                <select
                  id="ticketId"
                  value={formData.ticketId}
                  onChange={handleChange("ticketId")}
                  className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                  required
                  disabled={availableTickets.length === 0 || !currentUser?.id}
                >
                  {availableTickets.map((ticket) => (
                    <option key={ticket.id} value={ticket.id}>
                      {ticket.ticket_type} - {formatRupiah(Number(ticket.price))} (sisa {ticket.available})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="ticketQty">Jumlah Tiket</Label>
                <Input
                  id="ticketQty"
                  type="number"
                  min="1"
                  value={formData.ticketQty}
                  onChange={handleChange("ticketQty")}
                  required
                  disabled={!currentUser?.id}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Catatan (Opsional)</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={handleChange("notes")}
                  placeholder="Contoh: ingin kursi area depan"
                  disabled={!currentUser?.id}
                />
              </div>

              {errorMessage ? (
                <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>
              ) : null}

              {!loadingPage && availableTickets.length === 0 ? (
                <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-700">
                  Tiket untuk event ini sedang habis.
                </p>
              ) : null}

              {successMessage ? (
                <p className="rounded-md bg-green-50 p-3 text-sm text-green-700">{successMessage}</p>
              ) : null}

              <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                <Button
                  type="submit"
                  className="sm:flex-1"
                  disabled={loading || loadingPage || availableTickets.length === 0 || !currentUser?.id}
                >
                  {loading ? "Mengirim..." : "Kirim Registrasi"}
                </Button>
                <Link className="sm:flex-1" to="/event">
                  <Button type="button" variant="outline" className="w-full">
                    Kembali ke Event
                  </Button>
                </Link>
                {!currentUser?.id ? (
                  <Link className="sm:flex-1" to="/masuk">
                    <Button type="button" variant="secondary" className="w-full">
                      Login Dulu
                    </Button>
                  </Link>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
