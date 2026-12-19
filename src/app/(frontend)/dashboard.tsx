'use client'

import { useEffect, useRef, useState } from 'react'
import { commissionSignal, DAY, summarize, weekStart, zone, type DashboardData, type DashboardRow } from '@/lib/commission-dashboard'

const shapes = {
  home: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  chart: 'M3 20h18M5 20V11h3v9m3 0V4h3v16m3 0v-6h3v6',
  coins: 'M3 6c0 2 4 3 9 3s9-1 9-3-4-3-9-3-9 1-9 3Zm0 0v6c0 2 4 3 9 3s9-1 9-3V6M3 12v6c0 2 4 3 9 3s9-1 9-3v-6',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2Z',
  people: 'M15 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM6 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2ZM4 8a2 2 0 1 0 1 4M20 8a2 2 0 1 1-1 4M2 18v-1a3 3 0 0 1 3-3m17 4v-1a3 3 0 0 0-3-3',
  target: 'M20.5 9a9 9 0 1 1-5.5-5.5M16 12a4 4 0 1 1-4-4m0 4 8-8m0 0V2m0 2h2',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v13H3V7a2 2 0 0 1 2-2Zm2-2v4m10-4v4M3 10h18m-13 5h2',
  search: 'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  refresh: 'M20 8a8 8 0 0 0-14-2L3 9m0-6v6h6m-5 7a8 8 0 0 0 14 2l3-3m0 6v-6h-6',
  arrow: 'M6 18 18 6M8 6h10v10',
  chevron: 'm6 9 6 6 6-6',
  right: 'm9 6 6 6-6 6',
  left: 'm15 6-6 6 6 6',
  trophy: 'M7 3h10v8a5 5 0 0 1-10 0zM7 5H3v3a4 4 0 0 0 4 4m10-7h4v3a4 4 0 0 1-4 4m-5 4v5m-4 0h8',
  receipt: 'M5 3h14v18l-3-2-4 2-4-2-3 2zM8 8h8m-8 4h8m-8 4h4',
  activity: 'M3 12h4l3-7 4 14 3-7h4',
  check: 'm5 12 4 4L19 6',
  link: 'M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2m2 6a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2',
} as const

type IconName = keyof typeof shapes
function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={shapes[name]} /></svg>
}

const panel = 'rounded-[24px] border border-white bg-[#fafbfe] shadow-[0_2px_4px_#252b4e08,0_5px_18px_#252b4e04]'
const muted = 'text-[#525b75]'
const iconButton = 'inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-[#e5e7f2] bg-white hover:bg-[#eef1ff] disabled:cursor-default disabled:text-slate-400'
const pill = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-extrabold'
const amount = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 })
const fraction = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 })
const monthDay = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: zone })
const time = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: zone })
const date = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: zone })
const weekday = new Intl.DateTimeFormat('id-ID', { weekday: 'short', timeZone: zone })
const rupiah = (n: number) => `Rp ${amount.format(n)}`
const pct = (n: number) => `${fraction.format(n)}%`
const relative = (now: number, before: number) => before === 0 ? null : (now - before) / before * 100
const signed = (n: number) => `${n > 0 ? '+' : ''}${fraction.format(n)}`

function SectionTitle({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return <h2 className="flex items-center gap-3 text-lg font-extrabold tracking-[-0.035em]"><Icon name={icon} size={22} />{children}</h2>
}

function CommissionChart({ values, start }: { values: number[]; start: number | null }) {
  const peak = Math.max(...values)
  const unit = peak ? 10 ** Math.floor(Math.log10(peak / 4)) : 1
  const step = Math.max(1, Math.ceil(peak / 4 / unit) * unit)
  const top = step * 4
  return (
    <div className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 sm:gap-x-4" aria-label="Komisi terkonfirmasi per hari">
      <div aria-hidden="true" className="relative h-[166px] min-w-[30px] pr-1 text-right text-[12px] font-bold text-[#515970]">
        {Array.from({ length: 5 }, (_, i) => <span className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: `${i * 25}%` }} key={i}>{peak ? `Rp ${compact.format(top - i * step)}` : i === 4 ? 'Rp 0' : '—'}</span>)}
      </div>
      <div className="relative min-w-0">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 flex h-[166px] flex-col justify-between border-l border-[#e1e4ef]">
          {Array.from({ length: 5 }, (_, i) => <span key={i} className={i === 4 ? 'border-t border-[#d8ddea]' : 'border-t border-[#eaeaf3]'} />)}
        </div>
        {!peak && <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex h-[166px] items-center justify-center px-2"><span className="rounded-full border border-[#e8eaf2] bg-[#fafbfe] px-3 py-2 text-center text-sm font-bold text-[#525b75]">Belum ada komisi terkonfirmasi</span></div>}
        <div className="relative grid grid-cols-7">
          {values.map((value, i) => {
            const day = start === null ? null : start + i * DAY
            return <div key={i} className="flex min-w-0 flex-col items-center" title={value ? rupiah(value) : undefined}>
              <span className="sr-only">{day !== null ? monthDay.format(day) : ''}: {rupiah(value)}</span>
              <div aria-hidden="true" className="flex h-[166px] w-full items-end justify-center">{value > 0 && <div className="relative w-[60%] max-w-11 rounded-t-lg bg-gradient-to-t from-[#b6ed11] to-[#d5ff3f]" style={{ height: `${value / top * 100}%` }}><span className="absolute bottom-full left-1/2 mb-0.5 -translate-x-1/2 whitespace-nowrap text-[12px] font-extrabold">{compact.format(value)}</span></div>}</div>
              <div aria-hidden="true" className="mt-2 text-center text-[12px] font-bold capitalize leading-4 text-[#525b75]"><div>{day === null ? '—' : weekday.format(day)}</div><div>{day === null ? '—' : monthDay.format(day)}</div></div>
            </div>
          })}
        </div>
      </div>
    </div>
  )
}

const statuses = { pending: 'Tertunda', confirmed: 'Terkonfirmasi', cancelled: 'Dibatalkan' }
const statusColors = { pending: 'bg-[#fff3cf] text-[#6d4908]', confirmed: 'bg-[#eaf6d6] text-[#34540d]', cancelled: 'bg-[#fbe5e6] text-[#862934]' }
const nav = [
  { name: 'Komisi D', icon: 'home', section: 'overview' },
  { name: 'Laporan mingguan', icon: 'chart', section: 'report' },
  { name: 'Transaksi', icon: 'receipt', section: 'transactions' },
  { name: 'Donor', icon: 'people', section: 'donors' },
  { name: 'Target mingguan', icon: 'target', section: 'target' },
] as const

export default function Dashboard() {
  const [week, setWeek] = useState(0)
  const [today, setToday] = useState<number | null>(null)
  const [data, setData] = useState<DashboardData | null>(null)
  const [connection, setConnection] = useState<'loading' | 'live' | 'locked' | 'error'>('loading')
  const [refresh, setRefresh] = useState(0)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<DashboardRow['status'] | 'all'>('all')
  const [page, setPage] = useState(0)
  const [view, setView] = useState<'transactions' | 'donors'>('transactions')
  const [section, setSection] = useState<(typeof nav)[number]['section']>('overview')
  const search = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('week')
    if (requested && /^(0|[1-9]\d{0,2})$/.test(requested) && Number(requested) <= 520) {
      setWeek(Number(requested))
      setSection('transactions')
    }
    const onSaved = (event: StorageEvent) => {
      if (event.key === commissionSignal) setRefresh(value => value + 1)
    }
    window.addEventListener('storage', onSaved)
    return () => window.removeEventListener('storage', onSaved)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let busy = false
    async function sync() {
      if (busy || document.hidden || controller.signal.aborted) return
      busy = true
      setToday(weekStart(Date.now()))
      try {
        const response = await fetch(`/dashboard-data?week=${week}`, { cache: 'no-store', signal: controller.signal })
        if (controller.signal.aborted) return
        if (response.status === 401) {
          setData(null)
          setConnection('locked')
        } else if (response.ok) {
          const result = await response.json() as DashboardData
          if (!controller.signal.aborted) {
            setData(result)
            setConnection('live')
          }
        } else {
          setConnection('error')
        }
      } catch {
        if (!controller.signal.aborted) setConnection('error')
      } finally {
        busy = false
      }
    }
    void sync()
    const timer = window.setInterval(sync, 10_000)
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('focus', sync)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('focus', sync)
    }
  }, [week, refresh])

  const start = data?.start ?? (today === null ? null : today - week * 7 * DAY)
  const period = start === null ? 'Periode mingguan' : `${monthDay.format(start)} – ${monthDay.format(start + 6 * DAY)}`
  const rows = data?.rows ?? []
  const summary = summarize(rows)
  const daily = Array.from({ length: 7 }, () => 0)
  const donors = new Map<string, { name: string; code: string; count: number; total: number }>()
  for (const row of rows) {
    if (row.status !== 'confirmed' || start === null) continue
    const index = Math.floor((Date.parse(row.occurredAt) - start) / DAY)
    if (index >= 0 && index < 7) daily[index] += row.amount
    const code = row.donorCode.trim().toLowerCase()
    const donor = donors.get(code) ?? { name: row.donor, code: row.donorCode, count: 0, total: 0 }
    donor.count++
    donor.total += row.amount
    donors.set(code, donor)
  }
  const needle = query.trim().toLowerCase()
  const filteredRows = rows.filter(row => (status === 'all' || row.status === status) && `${row.donor} ${row.reference} ${row.donorCode}`.toLowerCase().includes(needle))
  const donorRows = [...donors.values()].filter(donor => `${donor.name} ${donor.code}`.toLowerCase().includes(needle)).sort((a, b) => b.total - a.total)
  const count = view === 'donors' ? donorRows.length : filteredRows.length
  const lastPage = Math.max(0, Math.ceil(count / 8) - 1)
  const activePage = Math.min(page, lastPage)
  const offset = activePage * 8
  const target = data?.target ?? null
  const progress = target !== null ? summary.total / target * 100 : null
  const dShare = summary.total ? summary.d / summary.total * 100 : 0
  const locked = connection === 'locked'
  const sourceText = { live: 'Sinkronisasi aktif', locked: 'Menunggu login pengguna', loading: 'Menghubungkan', error: 'Sinkronisasi terputus' }[connection]
  const metrics: { icon: IconName; label: string; value: string; description: string; delta?: string }[] = [
    { icon: 'coins', label: 'Total komisi', value: data ? rupiah(summary.total) : '—', description: 'vs. minggu sebelumnya',
      delta: data && relative(summary.total, data.previous.total) !== null ? `${signed(relative(summary.total, data.previous.total)!)}%` : undefined },
    { icon: 'activity', label: 'Tingkat konversi', value: summary.conversion === null ? '—' : pct(summary.conversion), description: 'Transaksi terkonfirmasi',
      delta: data && summary.conversion !== null && data.previous.conversion !== null ? `${signed(summary.conversion - data.previous.conversion)} pp` : undefined },
    { icon: 'people', label: 'Donor aktif', value: data ? amount.format(summary.donors) : '—', description: 'Donor unik pada periode ini',
      delta: data && data.previous.donors > 0 ? `${signed(summary.donors - data.previous.donors)}` : undefined },
    { icon: 'receipt', label: 'Total transaksi', value: data ? amount.format(rows.length) : '—', description: 'Semua status transaksi' },
  ]

  function changeWeek(value: number) {
    if (value === week) return
    setWeek(value)
    setData(null)
    setPage(0)
    if (!locked) setConnection('loading')
  }

  function navigate(destination: (typeof nav)[number]['section']) {
    setSection(destination)
    if (destination === 'transactions' || destination === 'donors') {
      setView(destination)
      setPage(0)
    }
    document.getElementById(destination === 'donors' ? 'transactions' : destination)?.scrollIntoView({ block: 'start' })
  }

  return (
    <div lang="id" className="min-h-screen bg-[#ebedf7] font-sans text-[#151721] lg:grid lg:grid-cols-[218px_minmax(0,1fr)]">
      <aside className="flex flex-col border-b border-white bg-[#f6f7fc] px-4 py-4 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-r lg:border-b-0 lg:px-4 lg:py-7">
        <a href="#overview" onClick={() => setSection('overview')} className="flex min-h-11 items-center gap-3 self-start rounded-xl px-2.5">
          <svg aria-hidden="true" viewBox="0 0 40 40" width="34" height="34" fill="none"><circle cx="20" cy="20" r="17" stroke="currentColor" strokeWidth="2.2" /><path d="M12 29V11h4v18zm6-18h4l8 18h-5z" fill="currentColor" /></svg>
          <span className="text-[21px] font-extrabold tracking-[-0.055em]">INFLUENCY</span>
        </a>
        <div className="mt-1 flex items-center gap-2 px-3 text-sm font-semibold text-[#525b75] lg:mt-3">Ruang kerja komisi</div>
        <p className="mt-10 hidden px-3 text-sm font-extrabold text-[#525b75] lg:block">Menu utama</p>
        <nav aria-label="Menu utama" className="mt-3 flex flex-wrap gap-1 lg:flex-col">
          <a href="/input-transaksi" className="flex min-h-11 items-center gap-2 rounded-full bg-[#d8f854] px-3 text-sm font-extrabold text-[#273310] hover:bg-[#c9ec39] lg:mb-2"><Icon name="receipt" size={18} /> Input transaksi</a>
          <a href={`/grup?week=${week}`} className="flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-extrabold text-[#4d5672] hover:bg-white"><Icon name="people" size={18} /> Grup Komisi</a>
          {nav.map(item => <button key={item.section} type="button" onClick={() => navigate(item.section)} aria-current={section === item.section ? 'location' : undefined} className={`flex min-h-11 items-center gap-2 rounded-full px-3 text-left text-sm font-bold lg:w-full lg:gap-2.5 ${section === item.section ? 'bg-white text-[#151721] shadow-[0_2px_8px_#2029480c]' : 'text-[#4d5672] hover:bg-white'}`}><Icon name={item.icon} size={18} /><span>{item.name}</span>{section === item.section && <span className="ml-auto hidden size-6 items-center justify-center rounded-full bg-[#c9d5fe] lg:flex"><Icon name="right" size={13} /></span>}</button>)}
        </nav>
        <div className="mt-auto hidden pt-8 lg:block">
          <div className={`${panel} relative isolate overflow-hidden p-4`}>
            <svg aria-hidden="true" className="absolute -right-3 -top-4 -z-10 w-24 text-[#e9efdc]" viewBox="0 0 96 96" fill="none"><circle cx="78" cy="24" r="63" stroke="currentColor" /><circle cx="78" cy="24" r="53" stroke="currentColor" /><circle cx="78" cy="24" r="43" stroke="currentColor" /><circle cx="78" cy="24" r="33" stroke="currentColor" /></svg>
            <span className="mb-3 inline-flex size-11 items-center justify-center rounded-full bg-[#d1fa28]"><Icon name="link" size={19} /></span>
            <p className="text-base font-extrabold tracking-tight">Ruang diskusi tim</p>
            <p className={`mt-1 text-sm leading-5 ${muted}`}>Bagikan laporan atau cek selisih komisi bersama tim.</p>
            <a href={`/grup?week=${week}`} className={`${pill} mt-4 w-full bg-[#171923] px-2 text-white hover:bg-[#2c3144]`}>Buka grup <Icon name="arrow" size={15} /></a>
          </div>
          <p className={`mt-4 px-2 text-sm font-semibold ${muted}`}>Zona waktu · WIB</p>
        </div>
      </aside>

      <main id="overview" className="mx-auto w-full min-w-0 max-w-[1600px] space-y-4 px-4 py-5 sm:px-6 lg:px-7 lg:py-7 xl:px-8">
        <header className="flex flex-wrap items-start justify-between gap-4 pb-1">
          <div>
            <p className={`mb-1 flex items-center gap-2 text-sm font-extrabold ${muted}`}>Dasbor <Icon name="right" size={13} /> Komisi</p>
            <h1 className="text-[39px] leading-none font-extrabold tracking-[-0.065em] sm:text-[44px]">Komisi D</h1>
            <p className={`mt-2 text-sm font-semibold sm:text-[15px] ${muted}`}>Pantau performa komisi dan aktivitas donor dalam satu tempat.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-center">
            <a href="/input-transaksi" className={`${pill} bg-[#d8f854] text-[#273310] hover:bg-[#c9ec39]`}><span aria-hidden="true" className="text-lg leading-none">+</span> Input transaksi</a>
            <button type="button" aria-label="Cari transaksi" className={iconButton} onClick={() => { navigate('transactions'); search.current?.focus({ preventScroll: true }) }}><Icon name="search" /></button>
            <button type="button" aria-label="Sinkronkan sekarang" className={iconButton} onClick={() => setRefresh(value => value + 1)}><Icon name="refresh" /></button>
            <a href="/login" className="flex min-h-11 items-center gap-2 rounded-full border border-white bg-[#fafbfe] py-1 pr-3 pl-1 text-sm font-extrabold shadow-sm hover:bg-white"><span className="grid size-8 place-items-center rounded-full bg-[#dce4fe]"><Icon name="user" size={16} /></span> {data ? 'Akun tim' : 'Login pengguna'} <Icon name="arrow" size={14} /></a>
          </div>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="relative inline-flex min-h-11 items-center rounded-full bg-[#d7e0fe] text-sm font-extrabold text-[#252e53]">
            <Icon name="calendar" size={18} />
            <select aria-label="Periode komisi" value={week} onChange={event => changeWeek(Number(event.target.value))} className="min-h-11 max-w-full appearance-none rounded-full bg-transparent py-2 pr-9 pl-3">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, ...(week > 8 ? [week] : [])].map(value => <option key={value} value={value}>{value === week ? period : value === 0 ? 'Minggu ini' : value === 1 ? 'Minggu lalu' : `${value} minggu lalu`}</option>)}
            </select>
            <span className="pointer-events-none absolute right-3"><Icon name="chevron" size={15} /></span>
            <span className="order-first w-3" />
          </div>
          <div className={`flex flex-wrap items-center gap-2 text-sm font-bold ${muted}`} role="status"><span className={`size-2.5 rounded-full ${connection === 'live' ? 'bg-[#548500]' : connection === 'error' ? 'bg-[#b65027]' : 'bg-[#636d8d]'}`} />{sourceText}{data && <span className="font-semibold">· {time.format(Date.parse(data.syncedAt))} WIB</span>}</div>
        </div>

        <section aria-label="Metrik utama" className="grid grid-cols-1 gap-3 min-[500px]:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric, i) => (
            <article key={metric.label} className={`${panel} min-w-0 px-4 py-4 sm:px-5 ${i === 0 ? 'border-[#e8ff92] bg-gradient-to-br from-[#efffc1] via-[#ddfa53] to-[#c9fa16]' : ''}`}>
              <div className="flex items-center justify-between">
                <span className={`inline-grid size-11 place-items-center rounded-full ${i === 0 ? 'bg-white/85' : 'bg-[#edf0fa]'}`}><Icon name={metric.icon} size={23} /></span>
                <span aria-hidden="true" className={`grid size-9 place-items-center rounded-full border ${i === 0 ? 'border-[#435213] text-[#263100]' : 'border-[#cad0e2] text-[#4c5676]'}`}><Icon name="arrow" size={17} /></span>
              </div>
              <p className={`mt-3 text-sm font-extrabold ${i === 0 ? 'text-[#303a17]' : muted}`}>{metric.label}</p>
              <p className="mt-0.5 break-words text-[clamp(1.65rem,2.45vw,2.45rem)] leading-tight font-extrabold tracking-[-0.065em] tabular-nums">{metric.value}</p>
              <p className={`mt-2 flex flex-wrap items-center gap-x-1.5 text-sm font-semibold ${i === 0 ? 'text-[#344215]' : muted}`}>{metric.delta !== undefined && <span className="font-extrabold">{metric.delta}</span>}{metric.description}</p>
            </article>
          ))}
        </section>

        <div className="grid items-stretch gap-4 xl:grid-cols-[minmax(0,1.66fr)_minmax(0,1fr)]">
          <section id="report" className={`${panel} scroll-mt-5 px-4 pt-3 pb-5 sm:px-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SectionTitle icon="chart">Grafik Komisi Mingguan</SectionTitle>
              <div className="inline-flex flex-wrap rounded-full border border-[#e6e8f1] bg-[#f1f3fa] p-0.5" aria-label="Pilihan minggu">
                {[{ value: 0, label: 'Minggu ini' }, { value: 1, label: 'Minggu lalu' }].map(item => <button key={item.value} type="button" aria-pressed={week === item.value} onClick={() => changeWeek(item.value)} className={`${pill} px-3 ${week === item.value ? 'bg-[#d7e0fe] text-[#243876]' : 'text-[#454e69] hover:bg-white'}`}>{item.label}</button>)}
              </div>
            </div>
            <CommissionChart values={daily} start={start} />
          </section>

          <section className={`${panel} px-4 py-4 sm:px-5`}>
            <SectionTitle icon="trophy">Ringkasan Komisi</SectionTitle>
            <p className={`mt-1.5 text-sm font-semibold ${muted}`}>Komposisi komisi terkonfirmasi</p>
            <div className="mt-5 flex flex-col items-center justify-center gap-5 min-[470px]:flex-row xl:gap-4 2xl:gap-6">
              <div className="relative grid aspect-square w-[158px] shrink-0 place-items-center rounded-full sm:w-[174px] xl:w-[150px] 2xl:w-[174px]" style={{ background: summary.total ? `conic-gradient(#c5f127 ${dShare}%, #a6baff 0)` : '#e5e9f6' }}>
                <div className="grid size-[78%] content-center rounded-full bg-[#fafbfe] px-2 text-center">
                  <span className="break-words text-lg leading-tight font-extrabold tracking-[-0.06em] 2xl:text-xl">{data ? rupiah(summary.total) : '—'}</span>
                  <span className={`mt-1 text-sm font-semibold ${muted}`}>Total komisi</span>
                </div>
              </div>
              <div className="grid min-w-0 gap-4">
                {[{ label: 'Komisi D', total: summary.d, fraction: dShare, color: 'bg-[#c5f127]' }, { label: 'Komisi lainnya', total: summary.total - summary.d, fraction: 100 - dShare, color: 'bg-[#a6baff]' }].map(item => <div key={item.label} className="flex items-start gap-2 text-sm"><span className={`mt-1 size-3 shrink-0 rounded-full ${item.color}`} /><div><p className={`font-bold ${muted}`}>{item.label}</p><p className="mt-0.5 break-words font-extrabold">{data ? rupiah(item.total) : '—'}</p><p className={`${muted} font-semibold`}>{summary.total ? pct(item.fraction) : '—'}</p></div></div>)}
              </div>
            </div>
          </section>
        </div>

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.66fr)_minmax(0,1fr)]">
          <section id="transactions" className={`${panel} min-w-0 scroll-mt-5 p-4 sm:p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SectionTitle icon={view === 'donors' ? 'people' : 'receipt'}>{view === 'donors' ? 'Donor Aktif' : 'Detail Transaksi'}</SectionTitle>
              <span className="rounded-full bg-[#e9edfa] px-3 py-1 text-[12px] font-extrabold text-[#465171]">{data ? `${amount.format(count)} ${view === 'donors' ? 'donor' : 'transaksi'}` : 'Payload CMS'}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#e0e4ef] bg-white px-3 text-[#525b75] focus-within:border-[#50649d]"><Icon name="search" size={16} /><input ref={search} aria-label={view === 'donors' ? 'Cari donor' : 'Cari donor atau referensi transaksi'} placeholder={view === 'donors' ? 'Cari donor…' : 'Cari donor atau referensi…'} value={query} onChange={event => { setQuery(event.target.value); setPage(0) }} className="min-h-11 w-full min-w-0 text-sm font-semibold text-[#151721] placeholder:text-[#58617a] focus-visible:outline-none" /></label>
              {view === 'transactions' && <select aria-label="Filter status" value={status} onChange={event => { setStatus(event.target.value as typeof status); setPage(0) }} className="min-h-11 max-w-full rounded-xl border border-[#e0e4ef] bg-white px-2.5 text-sm font-bold"><option value="all">Semua status</option>{Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>}
            </div>
            <div className="mt-3 rounded-xl border border-[#ebedf5]">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="bg-[#eef0f8] text-[#444e6b]"><tr>{(view === 'donors' ? ['Customer', 'Transaksi', 'Komisi'] : ['Customer', 'Tanggal', 'TM', 'Status', 'Komisi']).map((label, i, list) => <th key={label} scope="col" className={`px-2 py-2.5 font-extrabold sm:px-3 ${i === 0 ? 'w-[37%] rounded-tl-xl sm:w-[30%]' : ''} ${label === 'Tanggal' || label === 'TM' ? 'hidden sm:table-cell' : ''} ${label === 'TM' ? 'w-[12%]' : ''} ${i === list.length - 1 ? 'rounded-tr-xl text-right' : ''}`}>{label}</th>)}</tr></thead>
                <tbody>
                  {!count && <tr><td colSpan={view === 'donors' ? 3 : 5} className="px-3 py-6 text-center">
                    <span className="mx-auto grid size-10 place-items-center rounded-xl bg-[#edf0fa] text-[#4d597b]"><Icon name={view === 'donors' ? 'people' : 'receipt'} /></span>
                    <p className="mt-2 font-extrabold">{locked ? 'Masuk untuk melihat transaksi' : !data ? (connection === 'error' ? 'Data belum dapat dimuat' : 'Memuat data dari CMS') : needle || (view === 'transactions' && status !== 'all') ? 'Tidak ada hasil yang cocok' : view === 'donors' ? 'Belum ada donor aktif' : 'Belum ada transaksi'}</p>
                    <p className={`mx-auto mt-1 max-w-sm ${muted}`}>{locked ? 'Data customer dan transaksi hanya dapat diakses oleh anggota tim.' : connection === 'error' ? 'Dasbor akan mencoba menyinkronkan ulang.' : data ? 'Data akan muncul jika tersedia untuk periode dan filter ini.' : 'Grafik dan metrik menunggu data Payload.'}</p>
                    {locked && <a className={`${pill} mt-3 bg-[#d6e1ff] text-[#26365f] hover:bg-[#c1d1ff]`} href="/login">Login pengguna <Icon name="arrow" size={14} /></a>}
                  </td></tr>}
                  {view === 'transactions' && filteredRows.slice(offset, offset + 8).map(row => <tr key={row.id} className="border-t border-[#ebedf5]">
                    <td className="break-words px-2 py-2 font-extrabold sm:px-3">{row.donor}<span title={row.reference} className={`block truncate font-semibold ${muted}`}>{row.reference}</span><span className={`block font-semibold sm:hidden ${muted}`}>{date.format(Date.parse(row.occurredAt))} · TM {row.tm == null ? '—' : amount.format(row.tm)}</span></td>
                    <td className="hidden px-2 py-2 sm:table-cell sm:px-3">{date.format(Date.parse(row.occurredAt))}</td>
                    <td className="hidden break-words px-2 py-2 sm:table-cell">{row.tm == null ? '—' : amount.format(row.tm)}</td>
                    <td className="px-1 py-2 sm:px-2"><span className={`inline-block max-w-full break-words rounded-lg px-1.5 py-1 text-[12px] font-extrabold ${statusColors[row.status]}`}>{statuses[row.status]}</span></td>
                    <td className="break-words px-2 py-2 text-right font-extrabold sm:px-3">{rupiah(row.amount)}</td>
                  </tr>)}
                  {view === 'donors' && donorRows.slice(offset, offset + 8).map(donor => <tr key={donor.code} className="border-t border-[#ebedf5]"><td className="break-words px-2 py-2 font-extrabold sm:px-3">{donor.name}<span className={`block font-semibold ${muted}`}>{donor.code}</span></td><td className="px-2 py-2 sm:px-3">{amount.format(donor.count)}</td><td className="break-words px-2 py-2 text-right font-extrabold sm:px-3">{rupiah(donor.total)}</td></tr>)}
                </tbody>
              </table>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-[#eff8da] px-3 py-2 text-sm font-extrabold text-[#263210]"><span>Komisi terkonfirmasi {view === 'donors' ? 'donor' : 'periode ini'}</span><span>{data ? rupiah(summary.total) : '—'}</span></div>
            {count > 8 && <div className={`mt-3 flex items-center justify-between gap-2 text-sm font-bold ${muted}`}><span>{offset + 1}–{Math.min(offset + 8, count)} dari {count}</span><div className="flex gap-1"><button type="button" aria-label="Halaman sebelumnya" className={iconButton} disabled={activePage === 0} onClick={() => setPage(activePage - 1)}><Icon name="left" size={16} /></button><button type="button" aria-label="Halaman berikutnya" className={iconButton} disabled={activePage === lastPage} onClick={() => setPage(activePage + 1)}><Icon name="right" size={16} /></button></div></div>}
          </section>

          <div className="grid gap-4">
            <section id="target" className={`${panel} scroll-mt-5 px-4 py-4 sm:px-5`}>
              <SectionTitle icon="target">Target Mingguan</SectionTitle>
              <div className="mt-4 flex items-center gap-3">
                <div role="progressbar" aria-label="Pencapaian target mingguan" aria-valuenow={progress === null ? undefined : Math.min(100, Math.round(progress))} aria-valuetext={progress === null ? 'Target belum tersedia' : pct(progress)} className="h-3.5 flex-1 overflow-hidden rounded-full bg-[#e4e7f1]"><div className="h-full rounded-full bg-[#b9eb19]" style={{ width: `${Math.min(100, progress ?? 0)}%` }} /></div>
                <span className="text-xl font-extrabold tracking-tight">{progress === null ? '—' : pct(progress)}</span>
              </div>
              <dl className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 text-sm font-bold"><dt className={muted}>Target</dt><dd className="text-right font-extrabold">{target === null ? '—' : rupiah(target)}</dd><dt className={muted}>Pencapaian</dt><dd className="text-right font-extrabold">{data ? rupiah(summary.total) : '—'}</dd></dl>
            </section>
            <div className={`${panel} relative isolate flex min-h-[105px] items-center gap-3 overflow-hidden bg-gradient-to-br from-[#eef9d4] to-[#f8fbf3] p-4 sm:px-5`}>
              <svg aria-hidden="true" viewBox="0 0 130 95" fill="none" className="absolute -right-2 -bottom-2 -z-10 w-35 text-[#deefbf]"><path d="m5 95 39-39 21 19 45-56m-27 6 29-9-4 28" stroke="currentColor" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#d6f582] text-[#263e0b]"><Icon name={progress !== null && progress >= 100 ? 'check' : 'activity'} size={19} /></span>
              <div><p className="font-extrabold tracking-tight">{progress === null ? 'Pantau pencapaian' : progress >= 100 ? 'Target tercapai' : `${pct(progress)} dari target`}</p><p className="mt-1 text-sm font-semibold text-[#475537]">{progress === null ? 'Tetapkan target mingguan di Payload CMS.' : 'Dihitung dari komisi terkonfirmasi pada periode ini.'}</p></div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
