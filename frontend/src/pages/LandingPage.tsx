import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  Layers,
  Lock,
  Percent,
  PieChart,
  Receipt,
  Scale,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Split,
  Users,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';

const SHOWCASE_TABS = [
  {
    id: 'ledger',
    label: 'Command Center',
    title: 'Real-time group & personal ledger',
    desc: 'Track monthly burn, net owed balances, and pending settlements from one midnight-navy workspace.',
    rows: [
      { name: 'Goa Villa Booking', group: 'Goa Trip', payer: 'Aarav', amount: '₹18,400', status: 'Split 4 ways' },
      { name: 'Blue Tokai & Brunch', group: 'Weekend', payer: 'Priya', amount: '₹2,150', status: 'Itemized' },
      { name: 'Fiber Broadband Bill', group: 'Flat 402', payer: 'Rohan', amount: '₹1,199', status: 'Equal' },
    ],
  },
  {
    id: 'splits',
    label: '5-Mode Splits',
    title: 'Exact cent-level bill splitting',
    desc: 'Switch between Equal, Custom, Percentage, Share weights, or Item-by-Item assignment with zero rounding drift.',
    rows: [
      { name: 'Aarav (Host)', group: '2 shares', payer: '50.0%', amount: '₹2,400.00', status: 'Paid' },
      { name: 'Priya', group: '1 share', payer: '25.0%', amount: '₹1,200.00', status: 'Owes ₹1,200' },
      { name: 'Rohan', group: '1 share', payer: '25.0%', amount: '₹1,200.00', status: 'Owes ₹1,200' },
    ],
  },
  {
    id: 'settle',
    label: 'Debt Simplifier',
    title: 'Fewer transfers, zero confusion',
    desc: 'Greedy creditor-debtor matching nets out circular IOUs across your entire group automatically.',
    rows: [
      { name: 'Rohan → Aarav', group: 'Goa Trip', payer: 'UPI', amount: '₹3,250.00', status: 'Suggested' },
      { name: 'Priya → Aarav', group: 'Goa Trip', payer: 'Bank', amount: '₹1,100.00', status: 'Confirmed' },
      { name: 'All Circular Debts', group: 'Netted', payer: 'Greedy', amount: '6 → 2 txns', status: 'Optimized' },
    ],
  },
] as const;

export function LandingPage() {
  const [activeTab, setActiveTab] = useState<'ledger' | 'splits' | 'settle'>('ledger');
  const currentTab = SHOWCASE_TABS.find((t) => t.id === activeTab) || SHOWCASE_TABS[0];

  return (
    <div className="min-h-screen bg-[#F5F7FF] text-[#080D1B] selection:bg-brand-600 selection:text-white">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-[#080D1B]">
              SplitWise<span className="text-brand-600">X</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#showcase" className="hover:text-[#080D1B] transition-colors">
              Product
            </a>
            <a href="#features" className="hover:text-[#080D1B] transition-colors">
              Features
            </a>
            <a href="#splitting" className="hover:text-[#080D1B] transition-colors">
              Splitting
            </a>
            <a href="#ocr" className="hover:text-[#080D1B] transition-colors">
              Receipt OCR
            </a>
            <a href="#security" className="hover:text-[#080D1B] transition-colors">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/login">
              <Button variant="ghost" size="sm" className="text-slate-700 hover:bg-slate-100 hover:text-[#080D1B]">
                Log in
              </Button>
            </Link>
            <Link to="/register">
              <Button size="sm">
                Get Started <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* 1. Hero Section */}
      <section className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-brand-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 -left-24 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl"
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3.5 py-1 text-xs font-semibold text-brand-700 shadow-soft">
                <Zap className="h-3.5 w-3.5 text-brand-600" />
                Smart Expense &amp; Split-Bill Platform
              </span>

              <h1 className="text-4xl font-extrabold tracking-tight text-[#080D1B] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
                Shared expenses,{' '}
                <span className="text-brand-600">engineered for zero friction.</span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Split bills across five precision modes, scan receipts with OCR, simplify
                multi-person debts automatically, and track personal analytics in one unified
                fintech workspace.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/register">
                  <Button size="lg">
                    Get Started Free <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <a href="#showcase">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-slate-300 bg-white text-[#080D1B] hover:bg-slate-50"
                  >
                    Explore Live Preview
                  </Button>
                </a>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200/80 max-w-md">
                <div>
                  <p className="text-xl font-extrabold text-[#080D1B]">5 Modes</p>
                  <p className="text-xs text-slate-500">Exact cent rounding</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-brand-600">OCR Ready</p>
                  <p className="text-xs text-slate-500">Auto-parse receipts</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-emerald-600">CSV &amp; PDF</p>
                  <p className="text-xs text-slate-500">Audit-ready reports</p>
                </div>
              </div>
            </motion.div>

            {/* Layered Floating Dark Dashboard Preview */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="lg:col-span-6 relative"
            >
              <div className="rounded-3xl border border-[#1E2B45] bg-[#080D1B] p-6 text-[#F5F7FF] shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#1E2B45] pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#6955F5] text-white">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold">Goa Weekend · Live Ledger</p>
                      <p className="text-[11px] text-[#91A0B8]">4 active members</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#20C997]/15 px-3 py-1 text-[11px] font-semibold text-[#20C997]">
                    Debts Simplified
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-[#1E2B45] bg-[#151F33] p-3.5">
                    <p className="text-[11px] text-[#91A0B8]">Group Spend</p>
                    <p className="mt-1 text-lg font-bold text-[#F5F7FF]">₹24,800</p>
                  </div>
                  <div className="rounded-2xl border border-[#1E2B45] bg-[#151F33] p-3.5">
                    <p className="text-[11px] text-[#91A0B8]">You Paid</p>
                    <p className="mt-1 text-lg font-bold text-[#9385FF]">₹9,400</p>
                  </div>
                  <div className="rounded-2xl border border-[#1E2B45] bg-[#151F33] p-3.5">
                    <p className="text-[11px] text-[#91A0B8]">Owed to You</p>
                    <p className="mt-1 text-lg font-bold text-[#20C997]">+₹3,200</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  {[
                    { from: 'Rohan', to: 'You', amt: '₹1,850.00', via: 'UPI · Suggested' },
                    { from: 'Meera', to: 'You', amt: '₹1,350.00', via: 'Bank · Suggested' },
                  ].map((row, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-2xl border border-[#1E2B45] bg-[#111A2D] px-4 py-3"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#F5F7FF]">
                          {row.from} → {row.to}
                        </p>
                        <p className="text-[11px] text-[#91A0B8]">{row.via}</p>
                      </div>
                      <span className="text-sm font-bold text-[#20C997]">{row.amt}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Floating Pill */}
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:-left-5 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-card"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#080D1B]">Zero Rounding Drift</p>
                  <p className="text-[11px] text-slate-500">Shares always sum to ₹0.01</p>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Product Showcase */}
      <section id="showcase" className="border-t border-slate-200/80 bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
                Interactive Showcase
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#080D1B]">
                Designed like a modern financial command center
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {SHOWCASE_TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                    activeTab === t.id
                      ? 'bg-[#080D1B] text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 rounded-3xl border border-[#1E2B45] bg-[#080D1B] p-6 text-[#F5F7FF] lg:grid-cols-12 lg:p-8">
            <div className="lg:col-span-5 flex flex-col justify-center space-y-4">
              <span className="inline-flex w-fit rounded-full bg-[#6955F5]/20 px-3 py-1 text-xs font-semibold text-[#9385FF]">
                {currentTab.label}
              </span>
              <h3 className="text-2xl font-bold">{currentTab.title}</h3>
              <p className="text-sm leading-relaxed text-[#91A0B8]">{currentTab.desc}</p>
              <Link to="/register" className="pt-2">
                <Button size="sm" variant="emerald">
                  Try it in your workspace <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
            <div className="lg:col-span-7 space-y-3">
              {currentTab.rows.map((r, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-2xl border border-[#1E2B45] bg-[#151F33] px-4 py-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#F5F7FF]">{r.name}</p>
                    <p className="text-xs text-[#91A0B8]">
                      {r.group} · {r.payer}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#F5F7FF]">{r.amount}</p>
                    <span className="text-[11px] font-medium text-[#20C997]">{r.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Feature Grid */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Capabilities</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#080D1B]">
              Built for real-world group &amp; personal finance
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Scale,
                title: 'Greedy Debt Simplification',
                desc: 'Automatically nets circular IOUs across members so groups settle in fewer transactions.',
              },
              {
                icon: ScanLine,
                title: 'Receipt OCR & Review',
                desc: 'Upload images or PDFs, preprocess with OpenCV, extract fields, and confirm before saving.',
              },
              {
                icon: BarChart3,
                title: 'Live Spending Analytics',
                desc: 'Interactive Recharts trends, category donuts, and personal vs. shared spend comparisons.',
              },
              {
                icon: Users,
                title: 'Invite-Code Groups',
                desc: 'Organize trips, hostels, roommates, and events with 8-character invite codes and roles.',
              },
              {
                icon: FileSpreadsheet,
                title: 'CSV & PDF Exports',
                desc: 'Download filtered expense spreadsheets and formatted PDF summaries anytime.',
              },
              {
                icon: CreditCard,
                title: 'Settlement Ledger',
                desc: 'Record Cash, UPI, or Bank repayments with pending, confirmed, and cancelled states.',
              },
            ].map((f, idx) => {
              const Icon = f.icon;
              return (
                <div
                  key={idx}
                  className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#080D1B]">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Five Expense Splitting Methods */}
      <section id="splitting" className="border-t border-slate-200/80 bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
              Splitting Engine
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#080D1B]">
              Five precision splitting modes
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Every mode runs deterministic cent-level remainder distribution so shares always equal
              the exact bill total.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { icon: Split, title: 'Equal', desc: 'Divide evenly among selected participants.' },
              { icon: Receipt, title: 'Custom', desc: 'Enter exact amounts validated to the cent.' },
              { icon: Percent, title: 'Percentage', desc: 'Assign % shares validated to 100%.' },
              { icon: Layers, title: 'Share-Based', desc: 'Weight by shares (e.g. 2x, 1x, 3x).' },
              { icon: CheckCircle2, title: 'Itemized', desc: 'Assign line items, tax & discounts per person.' },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <div
                  key={m.title}
                  className="rounded-2xl border border-slate-200/80 bg-[#F5F7FF] p-5"
                >
                  <Icon className="h-5 w-5 text-brand-600" />
                  <h3 className="mt-3 text-sm font-bold text-[#080D1B]">{m.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{m.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Receipt OCR & 6. Debt Simplification & 7. Analytics Preview */}
      <section id="ocr" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* OCR Demo */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600">
                <ScanLine className="h-4 w-4" /> Receipt OCR
              </div>
              <h3 className="mt-3 text-lg font-bold text-[#080D1B]">Scan, Review &amp; Split</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Upload a receipt image, review extracted merchant, tax, and date, edit any uncertain
                fields, and convert directly into an expense.
              </p>
              <div className="mt-4 rounded-2xl bg-[#F5F7FF] p-3.5 text-xs space-y-1.5 border border-slate-200/70">
                <div className="flex justify-between">
                  <span className="text-slate-500">Merchant</span>
                  <span className="font-semibold">Spice Route Bistro</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Tax (GST)</span>
                  <span className="font-semibold">₹180.00</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5">
                  <span className="font-semibold">Total</span>
                  <span className="font-bold text-brand-600">₹2,180.00</span>
                </div>
              </div>
            </div>

            {/* Debt Simplification */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
                <Scale className="h-4 w-4" /> Debt Simplification
              </div>
              <h3 className="mt-3 text-lg font-bold text-[#080D1B]">Minimal Settlement Graph</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Matches largest debtors with largest creditors so nobody makes redundant back-and-forth
                payments.
              </p>
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                  <span>Before: 5 pairwise debts</span>
                  <span>→ After: 2 transfers</span>
                </div>
                <div className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600">
                  Net Balance = Total Paid − Total Share + Settlements
                </div>
              </div>
            </div>

            {/* Analytics Preview */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600">
                <PieChart className="h-4 w-4" /> Financial Analytics
              </div>
              <h3 className="mt-3 text-lg font-bold text-[#080D1B]">Real-Time Insights</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Monitor monthly/weekly burn, top spending categories, and personal vs. group
                expenses from real stored records.
              </p>
              <div className="mt-4 flex items-end gap-2 h-20 px-2">
                {[35, 62, 48, 84, 56, 92].map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      style={{ height: `${h}%` }}
                      className={`w-full rounded-t-lg ${i === 5 ? 'bg-brand-600' : 'bg-brand-200'}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. How It Works */}
      <section className="border-t border-slate-200/80 bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Workflow</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#080D1B]">
              Three steps to calm shared finances
            </h2>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Create a group or track solo',
                desc: 'Set up Trips, Roommates, or Hostels and invite members with an 8-character code.',
              },
              {
                step: '02',
                title: 'Add or scan bills',
                desc: 'Use OCR or manual entry and split equally, by custom amounts, %, shares, or items.',
              },
              {
                step: '03',
                title: 'Simplify & settle up',
                desc: 'View simplified transfers, record UPI/Cash/Bank payments, and export CSV or PDF reports.',
              },
            ].map((s) => (
              <div key={s.step} className="rounded-2xl border border-slate-200/80 bg-[#F5F7FF] p-6">
                <span className="text-xs font-bold tracking-widest text-brand-600">STEP {s.step}</span>
                <h3 className="mt-2 text-lg font-bold text-[#080D1B]">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Security & Privacy + 10. Product Benefits */}
      <section id="security" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="rounded-3xl border border-[#1E2B45] bg-[#080D1B] p-8 text-[#F5F7FF]">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6955F5]/20 text-[#9385FF]">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-2xl font-bold">Security &amp; Privacy by Design</h3>
            <p className="mt-2 text-sm text-[#91A0B8]">
              Your financial records and uploaded receipts are protected end-to-end.
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-[#F5F7FF]">
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#20C997]" /> Argon2id password hashing &amp; JWT sessions
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#20C997]" /> Strict group-membership authorization checks
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#20C997]" /> Private authenticated receipt storage
              </li>
            </ul>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-soft">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-2xl font-bold text-[#080D1B]">Why Teams &amp; Roommates Choose SplitWiseX</h3>
            <p className="mt-2 text-sm text-slate-600">
              Built to eliminate spreadsheet friction and awkward money conversations.
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-brand-600" /> Every dashboard metric comes from live database records
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-brand-600" /> Clear distinction between recording settlements &amp; bank transfers
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-brand-600" /> Instant CSV &amp; PDF exports for trips and reimbursements
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 11. Premium CTA */}
      <section className="border-t border-[#1E2B45] bg-[#080D1B] py-16 text-[#F5F7FF]">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight">
            Ready to bring clarity to your shared expenses?
          </h2>
          <p className="mt-3 text-sm text-[#91A0B8] sm:text-base">
            Create your account in seconds and start splitting bills with mathematical precision.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/register">
              <Button size="lg" className="bg-brand-600 text-white hover:bg-brand-500">
                Create Free Account <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button
                size="lg"
                variant="outline"
                className="border-[#2E3F66] bg-[#151F33] text-[#F5F7FF] hover:bg-[#1E2B45]"
              >
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 12. Footer */}
      <footer className="border-t border-slate-200 bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 font-semibold text-[#080D1B]">
            <Sparkles className="h-4 w-4 text-brand-600" />
            SplitWiseX — Smart Expense &amp; Split-Bill Tracker
          </div>
          <div className="flex items-center gap-6">
            <Link to="/login" className="hover:text-[#080D1B]">
              Login
            </Link>
            <Link to="/register" className="hover:text-[#080D1B]">
              Register
            </Link>
            <a href="#features" className="hover:text-[#080D1B]">
              Features
            </a>
            <a href="#security" className="hover:text-[#080D1B]">
              Security
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
