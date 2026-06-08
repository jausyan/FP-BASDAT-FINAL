import { useEffect, useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { getCurrentUser, setCurrentUser } from "../lib/authSession"
import { supabase } from "../lib/supabase"

const initialForm = {
  username: "",
  email: "",
  phone: "",
  ticketId: "",
  ticketQty: "1",
  paymentMethod: "QRIS",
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
  const [file, setFile] = useState(null)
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

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0]
    if (selectedFile) {
      if (!selectedFile.type.startsWith("image/")) {
        setErrorMessage("File harus berupa gambar (PNG, JPG, JPEG).")
        return
      }
      if (selectedFile.size > 2 * 1024 * 1024) {
        setErrorMessage("Ukuran file maksimal 2MB.")
        return
      }
      setFile(selectedFile)
      setErrorMessage("")
    }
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

    if (!file) {
      setLoading(false)
      setErrorMessage("Silakan upload bukti pembayaran terlebih dahulu.")
      return
    }

    if (sanitizedPhone.length > 20) {
      setLoading(false)
      setErrorMessage("Nomor HP maksimal 20 karakter.")
      return
    }

    try {
      // 1. Upload proof to Supabase Storage
      const fileExt = file.name.split(".").pop()
      const fileName = `${currentUser.id}_${Date.now()}.${fileExt}`
      const filePath = `proofs/${fileName}`

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("bukti_pembayaran")
        .upload(filePath, file)

      if (uploadError) throw new Error(`Gagal upload bukti: ${uploadError.message}`)

      // Get Public URL
      const { data: { publicUrl } } = supabase.storage
        .from("bukti_pembayaran")
        .getPublicUrl(filePath)

      // 2. Update user profile
      const { error: userUpdateError } = await supabase
        .from("users")
        .update({
          username: sanitizedUsername,
          email: sanitizedEmail,
          phone: sanitizedPhone,
        })
        .eq("id", currentUser.id)

      if (userUpdateError) throw userUpdateError

      const updatedUser = { ...currentUser, username: sanitizedUsername, email: sanitizedEmail, phone: sanitizedPhone }
      setCurrentUser(updatedUser)
      setLocalCurrentUser(updatedUser)

      const totalAmount = Number(selectedTicket.price) * quantity

      // 3. Create Order
      const { data: orderData, error: orderError } = await supabase
        .from("orders")
        .insert({
          user_id: currentUser.id,
          total_amount: totalAmount,
          payment_method: formData.paymentMethod,
          payment_proof_url: publicUrl,
        })
        .select("id")
        .single()

      if (orderError) throw orderError

      // 4. Create Order Details
      const { error: detailError } = await supabase.from("order_details").insert({
        order_id: orderData.id,
        ticket_id: selectedTicket.id,
        quantity,
        price: Number(selectedTicket.price),
        subtotal: totalAmount,
      })

      if (detailError) throw detailError

      // 5. Update Ticket Stock
      const { error: stockError } = await supabase
        .from("tickets")
        .update({ available: Number(selectedTicket.available) - quantity })
        .eq("id", selectedTicket.id)

      if (stockError) throw stockError

      setSuccessMessage("Registrasi berhasil. Pesanan kamu sudah tercatat.")
      setFormData((prev) => ({
        ...initialForm,
        username: prev.username,
        email: prev.email,
        phone: prev.phone,
      }))
      setFile(null)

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

    } catch (err) {
      setErrorMessage(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 p-6 md:p-12">
      <div className="mx-auto max-w-2xl">
        {/* Header Banner */}
        <div className="mb-8 rounded-2xl bg-gradient-to-r from-[#0F2A5F] to-[#1E4DB7] p-8 text-white shadow-lg">
          <h1 className="text-3xl font-bold mb-2">Selesaikan Pemesanan</h1>
          <p className="text-blue-100 text-sm md:text-base">
            Event: <span className="font-semibold text-blue-50">{eventData?.name ?? "-"}</span>
          </p>
        </div>

        {/* Main Card */}
        <Card className="border-0 shadow-2xl overflow-hidden">
          <CardContent className="p-0">
            {/* Alert Messages */}
            <div className="px-6 md:px-8 pt-6">
              {loadingPage ? (
                <div className="mb-6 flex items-center gap-3 rounded-xl bg-blue-50 p-4 border border-blue-200">
                  <div className="h-5 w-5 rounded-full border-2 border-blue-300 border-t-blue-600 animate-spin" />
                  <p className="text-sm font-medium text-blue-700">Memuat data event...</p>
                </div>
              ) : null}

              {!currentUser?.id ? (
                <div className="mb-6 rounded-xl bg-amber-50 p-4 border border-amber-200">
                  <p className="text-sm font-medium text-amber-900">
                    Kamu belum login. Silakan masuk dulu sebelum melakukan pemesanan.
                  </p>
                </div>
              ) : null}

              {errorMessage ? (
                <div className="mb-6 rounded-xl bg-red-50 p-4 border border-red-200">
                  <p className="text-sm font-medium text-red-800">{errorMessage}</p>
                </div>
              ) : null}

              {!loadingPage && availableTickets.length === 0 ? (
                <div className="mb-6 rounded-xl bg-amber-50 p-4 border border-amber-200">
                  <p className="text-sm font-medium text-amber-900">
                    Tiket untuk event ini sedang habis.
                  </p>
                </div>
              ) : null}
            </div>

            {/* Form */}
            <form className="space-y-8 px-6 md:px-8 py-6" onSubmit={handleSubmit}>
              {/* Section: Informasi Pribadi */}
              <div className="space-y-5">
                <div className="flex items-center gap-3 pb-3 border-b-2 border-slate-200">
                  <h3 className="font-semibold text-slate-800">Informasi Pribadi</h3>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="username" className="text-slate-700 font-semibold text-sm">
                      Username
                    </Label>
                    <Input
                      id="username"
                      value={formData.username}
                      onChange={handleChange("username")}
                      placeholder="Username"
                      readOnly
                      disabled
                      className="bg-slate-100 border-slate-300 text-slate-600 rounded-lg"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-slate-700 font-semibold text-sm">
                      Email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange("email")}
                      placeholder="nama@email.com"
                      readOnly
                      disabled
                      className="bg-slate-100 border-slate-300 text-slate-600 rounded-lg"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-slate-700 font-semibold text-sm">
                      Nomor HP
                    </Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={handleChange("phone")}
                      placeholder="08xxxxxxxxxx"
                      maxLength={20}
                      required
                      disabled={!currentUser?.id}
                      className="rounded-lg border-slate-300 placeholder:text-slate-400 focus-visible:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section: Detail Tiket */}
              <div className="space-y-5">
                <div className="flex items-center gap-3 pb-3 border-b-2 border-slate-200">
                  <h3 className="font-semibold text-slate-800">Detail Tiket</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="ticketId" className="text-slate-700 font-semibold text-sm">
                      Jenis Tiket
                    </Label>
                    <select
                      id="ticketId"
                      value={formData.ticketId}
                      onChange={handleChange("ticketId")}
                      className="flex h-11 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 transition"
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
                    <Label htmlFor="ticketQty" className="text-slate-700 font-semibold text-sm">
                      Jumlah Tiket
                    </Label>
                    <Input
                      id="ticketQty"
                      type="number"
                      min="1"
                      value={formData.ticketQty}
                      onChange={handleChange("ticketQty")}
                      required
                      disabled={!currentUser?.id}
                      className="rounded-lg border-slate-300 focus-visible:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section: Metode Pembayaran */}
              <div className="space-y-5">
                <div className="flex items-center gap-3 pb-3 border-b-2 border-slate-200">
                  <h3 className="font-semibold text-slate-800">Metode Pembayaran</h3>
                </div>

                <div className="space-y-3">
                  {/* QRIS Option */}
                  <label className="flex items-center p-4 rounded-lg border-2 border-slate-200 cursor-pointer hover:border-blue-400 hover:bg-blue-50/50 transition duration-200"
                    htmlFor="qris">
                    <input
                      type="radio"
                      id="qris"
                      name="paymentMethod"
                      value="QRIS"
                      checked={formData.paymentMethod === "QRIS"}
                      onChange={handleChange("paymentMethod")}
                      className="h-5 w-5 border-2 border-slate-300 text-blue-600 cursor-pointer"
                      disabled={!currentUser?.id}
                    />
                    <div className="ml-4 flex-1">
                      <p className="font-semibold text-slate-800">QRIS</p>
                      <p className="text-xs text-slate-500 mt-0.5">Scan QR Code untuk pembayaran cepat</p>
                    </div>
                  </label>

                  {/* Bank Transfer Option */}
                  <label className="flex items-center p-4 rounded-lg border-2 border-slate-200 cursor-pointer hover:border-blue-400 hover:bg-blue-50/50 transition duration-200"
                    htmlFor="bank-transfer">
                    <input
                      type="radio"
                      id="bank-transfer"
                      name="paymentMethod"
                      value="Bank Transfer"
                      checked={formData.paymentMethod === "Bank Transfer"}
                      onChange={handleChange("paymentMethod")}
                      className="h-5 w-5 border-2 border-slate-300 text-blue-600 cursor-pointer"
                      disabled={!currentUser?.id}
                    />
                    <div className="ml-4 flex-1">
                      <p className="font-semibold text-slate-800">Bank Transfer</p>
                      <p className="text-xs text-slate-500 mt-0.5">Transfer langsung ke rekening kami</p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Section: Upload Bukti Pembayaran */}
              <div className="space-y-5">
                <div className="flex items-center gap-3 pb-3 border-b-2 border-slate-200">
                  <h3 className="font-semibold text-slate-800">Bukti Pembayaran</h3>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-8 hover:border-[#1E4DB7] transition group cursor-pointer bg-slate-50">
                    <input
                      type="file"
                      id="paymentProof"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                      disabled={!currentUser?.id}
                    />
                    <label htmlFor="paymentProof" className="w-full h-full flex flex-col items-center cursor-pointer">
                      <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center text-[#1E4DB7] mb-4 group-hover:scale-110 transition">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <p className="text-sm font-bold text-slate-700">
                        {file ? file.name : "Klik untuk upload bukti pembayaran"}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">Format: PNG, JPG, JPEG (Max 2MB)</p>
                    </label>
                  </div>
                  {file && (
                    <div className="relative w-full h-48 rounded-xl overflow-hidden border border-slate-200">
                       <img 
                        src={URL.createObjectURL(file)} 
                        alt="Preview" 
                        className="w-full h-full object-contain bg-slate-100"
                       />
                       <button 
                        type="button"
                        onClick={() => setFile(null)}
                        className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full shadow-lg hover:bg-red-600 transition"
                       >
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                         </svg>
                       </button>
                    </div>
                  )}
                </div>
              </div>

              {successMessage ? (
                <div className="rounded-xl bg-green-50 p-4 border border-green-200">
                  <p className="text-sm font-medium text-green-800">{successMessage}</p>
                </div>
              ) : null}

              {/* Action Buttons */}
              <div className="flex flex-col gap-3 pt-4 sm:flex-row">
                <Button
                  type="submit"
                  className="sm:flex-1 bg-gradient-to-r from-[#1E4DB7] to-[#0F2A5F] hover:from-[#0F2A5F] hover:to-[#1E4DB7] text-white font-semibold py-3 rounded-lg transition duration-300 shadow-md hover:shadow-lg disabled:opacity-50"
                  disabled={loading || loadingPage || availableTickets.length === 0 || !currentUser?.id}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      Memproses...
                    </span>
                  ) : (
                    "Selesaikan Pemesanan"
                  )}
                </Button>
                <Link className="sm:flex-1" to="/event">
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="w-full border-2 border-slate-300 text-slate-700 font-semibold py-3 rounded-lg hover:bg-slate-50 transition duration-300"
                  >
                    Kembali
                  </Button>
                </Link>
                {!currentUser?.id ? (
                  <Link className="sm:flex-1" to="/masuk">
                    <Button 
                      type="button" 
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition duration-300"
                    >
                      Login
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
