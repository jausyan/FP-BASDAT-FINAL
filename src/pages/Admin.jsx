import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { supabase } from "../lib/supabase"
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card"
import { Button } from "../components/ui/button"
import { Badge } from "../components/ui/badge"
import Navbar from "../components/Navbar"
import { getAdminUser, clearAdminUser } from "../lib/authSession"

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value)
}

function formatDate(dateString) {
  if (!dateString) return "—"
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(new Date(dateString))
}

function calcRefundPct(eventDate) {
  if (!eventDate) return 75
  const diffTime = new Date(eventDate).getTime() - new Date().getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  if (diffDays >= 30) return 100
  if (diffDays >= 14) return 75
  if (diffDays >= 7) return 50
  if (diffDays >= 1) return 25
  return 0
}

export default function Admin() {
  const navigate = useNavigate()
  const [adminUser] = useState(() => getAdminUser())
  const [activeTab, setActiveTab] = useState("dashboard")
  const [cancellations, setCancellations] = useState([])
  const [orders, setOrders] = useState([])
  const [refunds, setRefunds] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Only allow admin session
    if (!adminUser) {
      navigate("/admin/login")
      return
    }
    fetchAllData()

    // Cleanup: clear admin user when leaving the admin panel
    // This ensures "every enter requires admin login"
    return () => {
      clearAdminUser()
    }
  }, [adminUser, navigate])

  const handleLogout = () => {
    clearAdminUser()
    navigate("/admin/login")
  }

  const fetchAllData = async () => {
    setLoading(true)
    try {
      // Fetch Cancellations with nested data
      const { data: cancelData, error: cancelError } = await supabase
        .from("cancellations")
        .select(`
          *,
          orders(
            id,
            total_amount,
            users(name),
            order_details(
              tickets(
                events(name, event_date)
              )
            )
          )
        `)
        .order("requested_at", { ascending: false })

      if (cancelError) throw cancelError
      setCancellations(cancelData || [])

      // Fetch All Orders
      const { data: orderData, error: orderError } = await supabase
        .from("orders")
        .select(`
          *,
          users(name)
        `)
        .order("order_date", { ascending: false })

      if (orderError) throw orderError
      setOrders(orderData || [])

      // Fetch Refunds
      const { data: refundData, error: refundError } = await supabase
        .from("refunds")
        .select("*")

      if (refundError) throw refundError
      setRefunds(refundData || [])

    } catch (error) {
      console.error("Error fetching admin data:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAllData()
  }, [])

  const handleAction = async (id, status, pct, total) => {
    const est = Math.round((total * pct) / 100)
    try {
      // 1. Update cancellation status (only if it is still pending)
      const { error: updateError } = await supabase
        .from("cancellations")
        .update({
          approval_status: status,
          refund_percentage: pct,
          estimated_refund_amount: est,
          approved_at: new Date().toISOString(),
        })
        .eq("id", id)

      if (updateError) throw updateError

      if (status === "approved") {
        // 2. Check if refund already exists to avoid unique constraint error
        const { data: existingRefund, error: checkError } = await supabase
          .from("refunds")
          .select("id")
          .eq("cancellation_id", id)
          .maybeSingle()

        if (checkError) throw checkError

        if (!existingRefund) {
          const { error: refundError } = await supabase.from("refunds").insert({
            cancellation_id: id,
            refund_method: "transfer_bank",
            refund_amount: est,
            refund_status: "pending",
            created_at: new Date().toISOString(),
          })
          if (refundError) throw refundError
        }

        // 3. Update order status to cancelled
        const cancelItem = cancellations.find(c => c.id === id)
        if (cancelItem?.order_id) {
          await supabase
            .from("orders")
            .update({ status: "cancelled" })
            .eq("id", cancelItem.order_id)
        }
      }

      alert(status === "approved" ? "Pengajuan disetujui!" : "Pengajuan ditolak!")
    } catch (error) {
      console.error("Error updating status:", error)
      alert("Gagal memperbarui status: " + error.message)
    } finally {
      // Selalu refresh data untuk sinkronisasi GUI meskipun terjadi error di langkah opsional
      await fetchAllData()
    }
  }

  const stats = {
    total: cancellations.length,
    pending: cancellations.filter((c) => c.approval_status === "pending").length,
    approved: cancellations.filter((c) => c.approval_status === "approved").length,
    rejected: cancellations.filter((c) => c.approval_status === "rejected").length,
    totalRefund: refunds.reduce((sum, r) => sum + Number(r.refund_amount || 0), 0),
    totalRevenue: orders.filter(o => o.status === 'paid').reduce((sum, o) => sum + Number(o.total_amount || 0), 0)
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar isLoggedIn={Boolean(adminUser?.id)} accountName={adminUser?.username ?? ""} sticky />

      {/* Hero Section for Admin */}
      <section className="w-full bg-gradient-to-r from-[#0F2A5F] to-[#1E4DB7] text-white py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <h1 className="text-4xl font-bold">Admin <span className="text-[#F5B041]">Panel</span></h1>
            <p className="text-blue-200 mt-2">Manage cancellations and monitor transactions in real-time.</p>
          </div>
          <div className="flex gap-2 bg-white/10 backdrop-blur-md p-1 rounded-xl border border-white/20">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`px-6 py-2 rounded-lg text-sm font-bold transition ${
                activeTab === "dashboard" ? "bg-[#F5B041] text-black shadow-lg" : "text-white hover:bg-white/10"
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab("cancellations")}
              className={`px-6 py-2 rounded-lg text-sm font-bold transition ${
                activeTab === "cancellations" ? "bg-[#F5B041] text-black shadow-lg" : "text-white hover:bg-white/10"
              }`}
            >
              Cancellations
            </button>
            <button
              onClick={() => setActiveTab("transactions")}
              className={`px-6 py-2 rounded-lg text-sm font-bold transition ${
                activeTab === "transactions" ? "bg-[#F5B041] text-black shadow-lg" : "text-white hover:bg-white/10"
              }`}
            >
              Transactions
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto py-10 px-6">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <p className="text-slate-500 animate-pulse">Memuat data panel admin...</p>
          </div>
        ) : (
          <>
            {activeTab === "dashboard" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard title="Total Pembatalan" value={stats.total} color="blue" />
                  <StatCard title="Menunggu Approval" value={stats.pending} color="amber" />
                  <StatCard title="Disetujui" value={stats.approved} color="emerald" />
                  <StatCard title="Total Refund" value={formatRupiah(stats.totalRefund)} color="rose" />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Financial Overview</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                                <span className="text-emerald-700 font-medium">Total Pendapatan (Paid)</span>
                                <span className="text-emerald-700 font-bold">{formatRupiah(stats.totalRevenue)}</span>
                            </div>
                            <div className="flex justify-between items-center p-3 bg-rose-50 rounded-lg">
                                <span className="text-rose-700 font-medium">Total Refund Keluar</span>
                                <span className="text-rose-700 font-bold">{formatRupiah(stats.totalRefund)}</span>
                            </div>
                            <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg border-t border-[#F5B041]">
                                <span className="text-[#0F2A5F] font-bold">Net Revenue</span>
                                <span className="text-[#0F2A5F] font-extrabold">{formatRupiah(stats.totalRevenue - stats.totalRefund)}</span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Cancellation Status</CardTitle>
                        </CardHeader>
                        <CardContent className="flex justify-center">
                           <div className="w-full space-y-2">
                               <StatusProgress label="Approved" value={stats.approved} total={stats.total} color="bg-emerald-500" />
                               <StatusProgress label="Pending" value={stats.pending} total={stats.total} color="bg-amber-500" />
                               <StatusProgress label="Rejected" value={stats.rejected} total={stats.total} color="bg-rose-500" />
                           </div>
                        </CardContent>
                    </Card>
                </div>
              </div>
            )}

            {activeTab === "cancellations" && (
              <Card className="border-none shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 text-slate-600 text-xs uppercase font-bold">
                      <tr>
                        <th className="px-6 py-4">Order ID</th>
                        <th className="px-6 py-4">User</th>
                        <th className="px-6 py-4">Reason</th>
                        <th className="px-6 py-4">Requested At</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Refund</th>
                        <th className="px-6 py-4">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {cancellations.length === 0 ? (
                        <tr>
                          <td colSpan="7" className="px-6 py-10 text-center text-slate-500">Belum ada pengajuan pembatalan.</td>
                        </tr>
                      ) : (
                        cancellations.map((c) => {
                          const eventDate = c.orders?.order_details?.[0]?.tickets?.events?.event_date
                          const isPending = c.approval_status === "pending"
                          const pct = isPending ? calcRefundPct(eventDate) : c.refund_percentage
                          const total = c.orders?.total_amount || 0
                          const est = Math.round((total * pct) / 100)

                          return (
                            <tr key={c.id} className="hover:bg-slate-50 transition">
                              <td className="px-6 py-4 font-mono text-xs text-[#F5B041] font-bold">{(c.order_id || "").substring(0, 8)}</td>
                              <td className="px-6 py-4 text-sm font-medium">{c.orders?.users?.name || "Unknown"}</td>
                              <td className="px-6 py-4 text-sm text-slate-500 max-w-xs truncate">{c.reason}</td>
                              <td className="px-6 py-4 text-sm text-slate-500">{formatDate(c.requested_at)}</td>
                              <td className="px-6 py-4">
                                <Badge className={
                                    c.approval_status === 'approved' ? 'bg-emerald-100 text-emerald-700' :
                                    c.approval_status === 'rejected' ? 'bg-rose-100 text-rose-700' :
                                    'bg-amber-100 text-amber-700'
                                }>
                                    {c.approval_status}
                                </Badge>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm font-bold text-slate-900">{formatRupiah(est)}</div>
                                <div className="text-[10px] text-slate-400 font-semibold uppercase">{pct}% of {formatRupiah(total)}</div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex gap-2">
                                  <Button
                                    size="sm"
                                    disabled={!isPending}
                                    onClick={() => handleAction(c.id, "approved", pct, total)}
                                    className="bg-[#F5B041] hover:bg-[#e09e34] text-black h-8 px-3 font-bold"
                                  >
                                    Approve
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    disabled={!isPending}
                                    onClick={() => handleAction(c.id, "rejected", 0, total)}
                                    className="h-8 px-3"
                                  >
                                    Reject
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {activeTab === "transactions" && (
              <Card className="border-none shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 text-slate-600 text-xs uppercase font-bold">
                      <tr>
                        <th className="px-6 py-4">Order ID</th>
                        <th className="px-6 py-4">User</th>
                        <th className="px-6 py-4">Date</th>
                        <th className="px-6 py-4">Amount</th>
                        <th className="px-6 py-4">Method</th>
                        <th className="px-6 py-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {orders.map((o) => (
                        <tr key={o.id} className="hover:bg-slate-50 transition">
                          <td className="px-6 py-4 font-mono text-xs text-[#F5B041] font-bold">{(o.id || "").substring(0, 8)}</td>
                          <td className="px-6 py-4 text-sm font-medium">{o.users?.name || "Unknown"}</td>
                          <td className="px-6 py-4 text-sm text-slate-500">{formatDate(o.order_date)}</td>
                          <td className="px-6 py-4 text-sm font-bold text-slate-900">{formatRupiah(o.total_amount)}</td>
                          <td className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">{o.payment_method || "N/A"}</td>
                          <td className="px-6 py-4">
                            <Badge className={
                                o.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                                o.status === 'cancelled' ? 'bg-rose-100 text-rose-700' :
                                'bg-slate-100 text-slate-600'
                            }>
                                {o.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function StatCard({ title, value, color }) {
  const colors = {
    blue: "border-l-[#0F2A5F] text-[#0F2A5F]",
    amber: "border-l-[#F5B041] text-[#F5B041]",
    emerald: "border-l-emerald-500 text-emerald-600",
    rose: "border-l-rose-500 text-rose-600",
  }

  return (
    <Card className={`border-l-4 ${colors[color] || "border-l-slate-500"}`}>
      <CardHeader className="pb-2">
        <p className="text-sm font-medium text-slate-500">{title}</p>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
      </CardContent>
    </Card>
  )
}

function StatusProgress({ label, value, total, color }) {
    const percentage = total > 0 ? (value / total) * 100 : 0
    return (
        <div className="space-y-1">
            <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-600">{label}</span>
                <span className="text-slate-900">{value} ({Math.round(percentage)}%)</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full ${color}`} style={{ width: `${percentage}%` }} />
            </div>
        </div>
    )
}
