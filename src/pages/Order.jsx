import { useEffect, useState } from "react"
import { useSearchParams, useNavigate } from "react-router-dom"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card"
import { Label } from "../components/ui/label"
import { Textarea } from "../components/ui/textarea"
import { supabase } from "../lib/supabase"

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value)
}

function calculateRefundPolicy(eventDate, totalAmount) {
  const currentDate = new Date()
  const targetDate = new Date(eventDate)
  const dayDiff = (targetDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24)

  let percentage = 0
  if (dayDiff >= 30) percentage = 90
  else if (dayDiff >= 14) percentage = 70
  else if (dayDiff >= 7) percentage = 50
  else if (dayDiff >= 1) percentage = 25

  const amount = Math.round((Number(totalAmount) * percentage) / 100)
  return { percentage, amount }
}

export default function Order() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const orderId = searchParams.get("orderId")

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(false)
  const [reason, setReason] = useState("")
  const [refundMethod, setRefundMethod] = useState("bank_transfer")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  useEffect(() => {
    if (!orderId) return

    const fetchOrderDetail = async () => {
      setLoading(true)
      setError("")
      const { data, error } = await supabase
        .from("orders")
        .select(
          `id,total_amount,
           order_details(id,quantity,tickets(id,ticket_type,events(id,name,event_date,location)))`
        )
        .eq("id", orderId)
        .single()

      setLoading(false)
      if (error) {
        setError(`Gagal mengambil detail order: ${error.message}`)
      } else {
        setOrder(data)
      }
    }

    fetchOrderDetail()
  }, [orderId])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    if (!reason.trim()) {
      setError("Alasan pembatalan wajib diisi.")
      return
    }

    const eventDate = order?.order_details?.[0]?.tickets?.events?.event_date
    if (!eventDate) {
      setError("Data tanggal acara tidak ditemukan.")
      return
    }

    setSubmitting(true)
    const { percentage, amount } = calculateRefundPolicy(eventDate, order.total_amount)

    // 1. Simpan ke tabel cancellations
    const { data: cancelData, error: cancelError } = await supabase
      .from("cancellations")
      .insert({
        order_id: order.id,
        reason: reason.trim(),
        approval_status: "pending",
        refund_percentage: percentage,
        estimated_refund_amount: amount,
      })
      .select("id")
      .single()

    if (cancelError) {
      setSubmitting(false)
      setError(`Gagal memproses pembatalan: ${cancelError.message}`)
      return
    }

    // 2. Simpan ke tabel refunds
    const { error: refundError } = await supabase.from("refunds").insert({
      cancellation_id: cancelData.id,
      refund_method: refundMethod,
      refund_amount: amount,
      refund_status: "pending",
    })

    setSubmitting(false)

    if (refundError) {
      setError(`Pembatalan diajukan, tapi pencatatan refund gagal: ${refundError.message}`)
      return
    }

    setSuccess("Pengajuan pembatalan dan refund Anda berhasil dikirim!")
    setTimeout(() => {
      navigate("/event") // Kembali ke halaman utama setelah sukses
    }, 2000)
  }

  if (!orderId) {
    return <div className="p-10 text-center text-red-500 font-bold">Order ID tidak valid.</div>
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10 flex items-center justify-center">
      <Card className="w-full max-w-xl border border-slate-200 shadow-md bg-white text-left">
        <CardHeader className="bg-[#0F2A5F] text-white rounded-t-xl">
          <CardTitle className="text-xl font-bold">Formulir Pengajuan Pembatalan</CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          
          {loading && <p className="text-center text-sm text-slate-500">Memuat rincian tiket...</p>}
          {error && <p className="text-sm font-medium text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">{error}</p>}
          {success && <p className="text-sm font-medium text-green-600 bg-green-50 p-3 rounded-lg border border-green-200">{success}</p>}

          {order && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs text-slate-700 space-y-1">
                <p className="text-sm font-bold text-slate-800 mb-1">Detail Tiket yang Dibatalkan:</p>
                <p><strong>Nama Event:</strong> {order.order_details?.[0]?.tickets?.events?.name}</p>
                <p><strong>Tipe Tiket:</strong> {order.order_details?.[0]?.tickets?.ticket_type}</p>
                <p><strong>Jumlah:</strong> {order.order_details?.[0]?.quantity} Tiket</p>
                <p><strong>Total Pembayaran:</strong> <span className="text-slate-900 font-bold">{formatRupiah(order.total_amount)}</span></p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reason" className="text-xs font-semibold text-slate-600">Alasan Pembatalan</Label>
                <Textarea
                  id="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Ketikkan alasan rasional mengapa Anda membatalkan pesanan..."
                  className="text-xs focus-visible:ring-blue-600"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="refund-method" className="text-xs font-semibold text-slate-600">Metode Pengembalian Dana (Refund)</Label>
                <select
                  id="refund-method"
                  value={refundMethod}
                  onChange={(e) => setRefundMethod(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-slate-300 bg-white px-3 py-1 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="e_wallet">E-Wallet</option>
                  <option value="qris">QRIS</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-red-500 hover:bg-red-600 text-white font-bold text-xs px-4 py-2 flex-1"
                >
                  {submitting ? "Mengirim..." : "Kirim Pengajuan"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => navigate("/event")}
                  className="text-xs px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold"
                >
                  Batal
                </Button>
              </div>
            </form>
          )}

        </CardContent>
      </Card>
    </div>
  )
}