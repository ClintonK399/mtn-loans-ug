import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Menu } from 'lucide-react';
import { MomoLogo, UgandaFlag } from '../components/Brand';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#0c3566] text-white flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-gradient-to-b from-[#0b3363] via-[#0e3d74] to-[#0b305c] flex flex-col justify-between shadow-2xl">
        {/* Top Navbar */}
        <div>
          <header className="flex items-center justify-between px-4 py-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <MomoLogo size="sm" />
              <div>
                <h1 className="font-bold text-[17px] leading-tight tracking-tight">
                  MTN Loans
                </h1>
                <p className="text-[10px] tracking-[0.2em] text-blue-200/80 uppercase">
                  UGANDA
                </p>
              </div>
            </div>
            <button
              type="button"
              className="w-10 h-10 rounded-lg border border-white/20 bg-white/5 flex items-center justify-center hover:bg-white/10 transition"
              aria-label="Menu"
            >
              <Menu className="w-5 h-5 text-white" />
            </button>
          </header>

          {/* Hero Section */}
          <main className="px-5 pt-9 pb-8 text-center flex flex-col items-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/20 bg-white/10 text-xs text-blue-100 mb-7 backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-[#fcd116]" />
              <UgandaFlag className="w-4 h-3 rounded-[1px]" />
              <span>Built for Uganda · UGX 100,000 – UGX 10,000,000</span>
            </div>

            <h2 className="text-[38px] font-extrabold leading-[1.15] tracking-tight mb-5">
              UGX loans,
              <br />
              <span className="text-[#fcd116]">made simple.</span>
            </h2>

            <p className="text-[15px] leading-relaxed text-blue-100/90 max-w-[340px] mb-8">
              Borrow from UGX 100,000 to UGX 10,000,000 and repay over 1 to 24
              months. Apply online in minutes — no paperwork, no branch queues,
              no collateral.
            </p>

            <div className="w-full space-y-3 mb-10">
              <button
                type="button"
                onClick={() => navigate('/loading')}
                className="w-full py-4 rounded-full bg-[#fcd116] hover:bg-[#f5c800] active:scale-[0.99] text-black font-bold text-[16px] shadow-lg transition flex items-center justify-center gap-2"
              >
                Get started <span className="text-lg leading-none">→</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/loading')}
                className="w-full py-4 rounded-full border border-white/30 bg-white/10 hover:bg-white/15 text-white font-semibold text-[16px] transition"
              >
                How it works
              </button>
            </div>
          </main>
        </div>

        {/* Footer Features */}
        <div className="border-t border-white/10 px-6 py-7 bg-[#0a2d57]/60">
          <ul className="space-y-4 text-[15px] text-blue-50">
            <li className="flex items-center gap-3">
              <Check className="w-4 h-4 text-[#fcd116] stroke-[3]" />
              <span>No collateral needed</span>
            </li>
            <li className="flex items-center gap-3">
              <Check className="w-4 h-4 text-[#fcd116] stroke-[3]" />
              <span>Payout to mobile money</span>
            </li>
            <li className="flex items-center gap-3">
              <Check className="w-4 h-4 text-[#fcd116] stroke-[3]" />
              <span>Decision in ~10 minutes</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}