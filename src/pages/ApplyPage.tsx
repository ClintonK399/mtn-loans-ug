import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronDown, ChevronUp, ChevronLeft } from 'lucide-react';
import { MomoLogo, UgandaFlag } from '../components/Brand';

interface FormData {
  amount: number;
  months: number;
  purpose: string;
  day: string;
  month: string;
  year: string;
  city: string;
  phone: string;
  email: string;
}

const PURPOSES = [
  'Business',
  'Education',
  'Medical',
  'Home improvement',
  'Agriculture',
  'Rent or housing',
  'Other',
];

const QUICK_AMOUNTS = [200000, 1000000, 2000000, 5000000, 10000000];
const REPAYMENT_PERIODS = [1, 3, 6, 12, 24];

const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1));
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const YEARS = Array.from({ length: 45 }, (_, i) => String(2008 - i));

export default function ApplyPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<number>(1);
  const [purposeOpen, setPurposeOpen] = useState<boolean>(false);
  const [otp, setOtp] = useState<string>('');

  const [form, setForm] = useState<FormData>({
    amount: 2000000,
    months: 6,
    purpose: 'Business',
    day: '7',
    month: 'May',
    year: '2004',
    city: 'Juja',
    phone: '07233669999',
    email: 'mahhhuuin@hhjjikmi',
  });

  const totalRepayment = Math.round(form.amount * (1 + 0.03 * form.months));
  const estimatedMonthly = Math.round(totalRepayment / form.months);

  const formatNumber = (num: number) => num.toLocaleString('en-US');

  const handleAmountInput = (val: string) => {
    const clean = val.replace(/[^0-9]/g, '');
    const parsed = clean ? parseInt(clean, 10) : 0;
    setForm((prev) => ({ ...prev, amount: parsed }));
  };

  const handleContinueStep1 = () => {
    if (!form.purpose) {
      setPurposeOpen(true);
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContinueStep2 = () => {
    setStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContinueStep3 = () => {
    setStep(4);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHeaderBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f5f8] flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-[#f3f5f8] flex flex-col shadow-xl">
        {/* Top Header */}
        <header className="bg-white px-4 py-3.5 flex items-center justify-between border-b border-slate-200/80 sticky top-0 z-20">
          <div
            onClick={() => navigate('/')}
            className="flex items-center gap-3 cursor-pointer"
          >
            <MomoLogo size="sm" />
            <div>
              <h1 className="font-bold text-[16px] text-slate-900 leading-tight">
                MTN Loans
              </h1>
              <p className="text-[10px] tracking-[0.18em] text-slate-400 uppercase">
                UGANDA
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleHeaderBack}
            className="flex items-center gap-1 text-[14px] font-semibold text-[#0e3f78] hover:opacity-80"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
            Back
          </button>
        </header>

        {/* Blue Hero Banner */}
        <div className="bg-gradient-to-b from-[#0c3566] to-[#103f78] text-white px-5 pt-4 pb-9">
          <p className="text-xs text-blue-200/80 mb-2.5">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="hover:underline"
            >
              Home
            </button>{' '}
            <span className="mx-1">›</span> Apply
          </p>
          <h2 className="text-[26px] font-extrabold leading-tight mb-2">
            Let's get you <span className="text-[#fcd116]">sorted.</span>
          </h2>
          <p className="text-[13.5px] text-blue-100/90 leading-relaxed mb-4">
            Four short steps, about three minutes. Have your MTN mobile money
            number ready — that's all we need.
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-blue-100/90">
            <span className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#fcd116] stroke-[3]" />
              Free to apply
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#fcd116] stroke-[3]" />
              MTN MoMo payout
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#fcd116] stroke-[3]" />
              Decision in ~10 min
            </span>
          </div>
        </div>

        {/* Form Card + Summary Card */}
        <div className="px-4 -mt-5 pb-8 space-y-4">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
            {/* Step Indicator */}
            <div className="flex items-center justify-between text-[11px] font-bold tracking-wider uppercase mb-2">
              <span className="text-[#0e3f78]">STEP {step} OF 4</span>
              <span className="text-slate-400 font-medium normal-case tracking-normal">
                {step === 1
                  ? 'Loan details'
                  : step === 2
                  ? 'Personal details'
                  : step === 3
                  ? 'Verify MoMo'
                  : 'Confirm & accept'}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-1 bg-slate-200 rounded-full mb-5 overflow-hidden">
              <div
                className="h-full bg-[#0e3f78] rounded-full transition-all duration-300"
                style={{ width: `${(step / 4) * 100}%` }}
              />
            </div>

            {/* STEP 1 */}
            {step === 1 && (
              <div>
                <h3 className="text-[20px] font-bold text-slate-900 mb-1.5">
                  How much do you need?
                </h3>
                <p className="text-[13.5px] text-slate-600 leading-relaxed mb-5">
                  Choose an amount between UGX 100,000 and UGX 10,000,000, and how
                  long you'd like to repay it over.
                </p>

                <label className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase mb-2">
                  LOAN AMOUNT
                </label>
                <div className="flex items-center border border-slate-300 rounded-xl px-3.5 py-3.5 mb-2 bg-white focus-within:border-[#0e3f78] focus-within:ring-1 focus-within:ring-[#0e3f78]">
                  <span className="font-bold text-[#0e3f78] text-[15px] mr-2.5">
                    UGX
                  </span>
                  <input
                    type="text"
                    value={formatNumber(form.amount)}
                    onChange={(e) => handleAmountInput(e.target.value)}
                    className="w-full text-[15px] text-slate-800 font-medium focus:outline-none bg-transparent"
                  />
                </div>
                <p className="text-[12.5px] text-slate-500 mb-5">
                  Between UGX 100,000 and UGX 10,000,000.
                </p>

                <label className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase mb-2.5">
                  QUICK PICK
                </label>
                <div className="flex flex-wrap gap-2 mb-6">
                  {QUICK_AMOUNTS.map((amt) => {
                    const selected = form.amount === amt;
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, amount: amt }))
                        }
                        className={`px-3.5 py-2 rounded-full text-[13px] font-semibold border transition ${
                          selected
                            ? 'bg-[#0e3f78] text-white border-[#0e3f78]'
                            : 'bg-white text-slate-800 border-slate-300 hover:border-slate-400'
                        }`}
                      >
                        UGX {formatNumber(amt)}
                      </button>
                    );
                  })}
                </div>

                <label className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase mb-2.5">
                  REPAYMENT PERIOD
                </label>
                <div className="flex flex-wrap gap-2 mb-6">
                  {REPAYMENT_PERIODS.map((m) => {
                    const selected = form.months === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, months: m }))
                        }
                        className={`px-4 py-2 rounded-full text-[13px] font-semibold border transition ${
                          selected
                            ? 'bg-[#0e3f78] text-white border-[#0e3f78]'
                            : 'bg-white text-slate-800 border-slate-300 hover:border-slate-400'
                        }`}
                      >
                        {m} {m === 1 ? 'month' : 'months'}
                      </button>
                    );
                  })}
                </div>

                <label className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase mb-2.5">
                  WHAT'S IT FOR?
                </label>

                <div className="relative">
                  {purposeOpen && (
                    <div className="mb-2 bg-white border border-[#0e3f78] rounded-xl overflow-hidden shadow-md divide-y divide-slate-100">
                      {PURPOSES.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => {
                            setForm((prev) => ({ ...prev, purpose: item }));
                            setPurposeOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 text-[14px] transition hover:bg-slate-50 ${
                            form.purpose === item
                              ? 'font-semibold text-[#0e3f78] bg-blue-50/40'
                              : 'text-slate-800'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setPurposeOpen(!purposeOpen)}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-[#0e3f78] bg-white text-[14px]"
                  >
                    <span
                      className={
                        form.purpose
                          ? 'text-slate-800 font-medium'
                          : 'text-slate-400'
                      }
                    >
                      {form.purpose || 'Select a purpose'}
                    </span>
                    {purposeOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#0e3f78]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#0e3f78]" />
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleContinueStep1}
                  className="w-full mt-5 py-3.5 rounded-full bg-[#0e3f78] hover:bg-[#0b3363] text-white font-bold text-[15px] transition shadow-sm"
                >
                  Continue
                </button>
              </div>
            )}

            {/* STEP 2 */}
            {step === 2 && (
              <div>
                <label className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase mb-2">
                  DATE OF BIRTH
                </label>
                <div className="grid grid-cols-3 gap-2.5 mb-1.5">
                  <div className="relative">
                    <select
                      value={form.day}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, day: e.target.value }))
                      }
                      className="w-full appearance-none border border-slate-300 rounded-xl px-3 py-3 text-[14px] text-slate-800 bg-white focus:outline-none focus:border-[#0e3f78]"
                    >
                      {DAYS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-3.5 pointer-events-none" />
                  </div>

                  <div className="relative">
                    <select
                      value={form.month}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, month: e.target.value }))
                      }
                      className="w-full appearance-none border border-slate-300 rounded-xl px-3 py-3 text-[14px] text-slate-800 bg-white focus:outline-none focus:border-[#0e3f78]"
                    >
                      {MONTHS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-3.5 pointer-events-none" />
                  </div>

                  <div className="relative">
                    <select
                      value={form.year}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, year: e.target.value }))
                      }
                      className="w-full appearance-none border border-slate-300 rounded-xl px-3 py-3 text-[14px] text-slate-800 bg-white focus:outline-none focus:border-[#0e3f78]"
                    >
                      {YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-3.5 pointer-events-none" />
                  </div>
                </div>
                <p className="text-[12.5px] text-slate-500 mb-4">
                  You must be 18 or older to apply.
                </p>

                <label className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase mb-2">
                  CITY / TOWN
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, city: e.target.value }))
                  }
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-3 text-[14.5px] text-slate-800 mb-4 focus:outline-none focus:border-[#0e3f78]"
                />

                <label className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase mb-2">
                  MTN MOBILE NUMBER
                </label>
                <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden mb-1.5 focus-within:border-[#0e3f78]">
                  <div className="px-3.5 py-3 bg-slate-50 border-r border-slate-200 flex items-center justify-center">
                    <UgandaFlag className="w-5 h-3.5 rounded-[1px]" />
                  </div>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="w-full px-3.5 py-3 text-[14.5px] text-slate-800 focus:outline-none"
                  />
                </div>
                <p className="text-[12.5px] text-slate-500 leading-relaxed mb-4">
                  Use 0... (e.g. 077 ...) or +256.... We'll send your one-time PIN
                  here.
                </p>

                <label className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase mb-2">
                  EMAIL ADDRESS{' '}
                  <span className="text-slate-400 normal-case font-normal">
                    (optional)
                  </span>
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, email: e.target.value }))
                  }
                  className="w-full border border-[#0e3f78] rounded-xl px-3.5 py-3 text-[14.5px] text-slate-800 mb-5 focus:outline-none"
                />

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-5 py-3.5 rounded-full border border-slate-300 bg-white text-[#0e3f78] font-semibold text-[14px] flex items-center gap-1 hover:bg-slate-50"
                  >
                    <ChevronLeft className="w-4 h-4" /> Back
                  </button>
                  <button
                    type="button"
                    onClick={handleContinueStep2}
                    className="flex-1 py-3.5 rounded-full bg-[#0e3f78] hover:bg-[#0b3363] text-white font-bold text-[15px] transition"
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3 */}
            {step === 3 && (
              <div>
                <h3 className="text-[20px] font-bold text-slate-900 mb-1.5">
                  Verify your MoMo number
                </h3>
                <p className="text-[13.5px] text-slate-600 leading-relaxed mb-5">
                  We sent a one-time PIN to{' '}
                  <span className="font-semibold text-slate-900">
                    {form.phone}
                  </span>
                  . Enter it below to confirm your application.
                </p>

                <label className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase mb-2">
                  ONE-TIME PIN
                </label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="• • • • • •"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-full border border-slate-300 rounded-xl px-4 py-3.5 text-center text-xl tracking-[0.4em] font-bold text-slate-800 mb-5 focus:outline-none focus:border-[#0e3f78]"
                />

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-5 py-3.5 rounded-full border border-slate-300 bg-white text-[#0e3f78] font-semibold text-[14px] flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" /> Back
                  </button>
                  <button
                    type="button"
                    onClick={handleContinueStep3}
                    className="flex-1 py-3.5 rounded-full bg-[#0e3f78] hover:bg-[#0b3363] text-white font-bold text-[15px] transition"
                  >
                    Verify & Continue
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4 */}
            {step === 4 && (
              <div>
                <h3 className="text-[20px] font-bold text-slate-900 mb-1.5">
                  Review & accept
                </h3>
                <p className="text-[13.5px] text-slate-600 leading-relaxed mb-5">
                  Confirm your details below. Your funds will be disbursed directly
                  to your MTN MoMo wallet.
                </p>

                <div className="bg-slate-50 rounded-xl p-4 space-y-2.5 text-[13.5px] mb-5 border border-slate-200/70">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Borrower</span>
                    <span className="font-semibold text-slate-800">
                      {form.city} · {form.phone}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Loan Amount</span>
                    <span className="font-bold text-slate-900">
                      UGX {formatNumber(form.amount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Repayment</span>
                    <span className="font-semibold text-slate-800">
                      {form.months} months
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Purpose</span>
                    <span className="font-semibold text-slate-800">
                      {form.purpose}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    navigate('/momo-login', {
                      state: {
                        amount: form.amount,
                        months: form.months,
                        purpose: form.purpose,
                        phone: form.phone,
                        city: form.city,
                      },
                    });
                  }}
                  className="w-full py-3.5 rounded-full bg-[#fcd116] hover:bg-[#f5c800] text-black font-bold text-[15px] transition shadow-sm mb-2.5"
                >
                  Accept & Get UGX {formatNumber(form.amount)}
                </button>

                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="w-full py-3 rounded-full border border-slate-300 text-slate-700 font-semibold text-[14px]"
                >
                  Back
                </button>
              </div>
            )}
          </div>

          {/* Application Summary Card */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
            <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase mb-1.5">
              YOUR APPLICATION
            </p>
            <h3 className="text-[26px] font-extrabold text-slate-900 leading-tight">
              UGX {formatNumber(form.amount)}
            </h3>
            <p className="text-[13.5px] text-slate-500 mb-4">
              Over {form.months} {form.months === 1 ? 'month' : 'months'}
            </p>

            <div className="border-t border-slate-100 pt-3.5 space-y-2.5 text-[13.5px] mb-4">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Estimated monthly</span>
                <span className="font-bold text-slate-900">
                  UGX {formatNumber(estimatedMonthly)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Total repayment</span>
                <span className="font-bold text-slate-900">
                  UGX {formatNumber(totalRepayment)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Purpose</span>
                <span className="font-bold text-slate-900">
                  {form.purpose || '—'}
                </span>
              </div>
            </div>

            <div className="bg-[#fffdf0] border border-[#f5e49c] rounded-xl p-3.5 text-[12.5px] text-[#6e5614] leading-relaxed">
              For illustration, we use a sample 3% monthly flat rate. Your final
              rate depends on your profile and is shown before you accept.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}