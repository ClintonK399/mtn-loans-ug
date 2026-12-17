import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Lock, X } from 'lucide-react';

export default function MomoLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as { phone?: string }) || {};

  const [phone, setPhone] = useState(state.phone || '07233669999');
  const [pin, setPin] = useState('12345');
  const [verifying, setVerifying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();

    if (!phone.trim()) {
      setNotice('Enter MTN number.');
      return;
    }

    if (!pin.trim()) {
      setNotice('Enter your MTN MoMo PIN.');
      return;
    }

    setVerifying(true);

    setTimeout(() => {
      setVerifying(false);
      navigate('/sms-verification', {
        state: { phone },
      });
    }, 1800);
  };

  return (
    <div className="min-h-screen bg-[#dfe6f0] flex justify-center items-center p-4">
      <div className="w-full max-w-[430px] min-h-screen sm:min-h-0 flex items-center justify-center relative">
        {/* Main Login Card */}
        <div className="w-full bg-white rounded-[24px] p-6 shadow-sm relative">
          {/* Close Button */}
          <button
            type="button"
            onClick={() => navigate('/apply')}
            className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 transition"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Lock Icon */}
          <div className="w-16 h-16 rounded-2xl bg-[#eaf1fb] flex items-center justify-center mx-auto mb-5 mt-2">
            <Lock className="w-7 h-7 text-[#12417a] stroke-[2]" />
          </div>

          <h1 className="text-[21px] font-bold text-slate-900 text-center mb-2">
            Login to your MTN MoMo account
          </h1>
          <p className="text-[13.5px] text-slate-500 text-center leading-relaxed mb-6">
            To proceed with the application, please sign in with your MTN MoMo
            number and PIN.
          </p>

          <form onSubmit={handleLogin}>
            <label className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase mb-2">
              MTN PHONE NUMBER
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-4 py-3.5 text-[15px] text-slate-900 mb-4 focus:outline-none focus:border-[#12417a]"
            />

            <label className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase mb-2">
              PIN
            </label>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="w-full border-2 border-[#12417a] rounded-xl px-4 py-3.5 text-center text-xl tracking-[0.5em] text-slate-900 focus:outline-none"
            />
            <p className="text-[12.5px] text-slate-500 mt-1.5 mb-6">
              Enter the PIN you set for your MTN account.
            </p>

            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#12417a] hover:bg-[#0e3566] text-white font-bold text-[15px] transition"
            >
              Login
            </button>
          </form>
        </div>

        {/* Verifying Credentials Modal */}
        {verifying && (
          <div className="fixed inset-0 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-5 z-50">
            <div className="bg-white rounded-[20px] p-7 max-w-[320px] w-full text-center shadow-2xl">
              <div className="relative w-12 h-12 mx-auto mb-4">
                <div className="w-12 h-12 rounded-full border-4 border-slate-200" />
                <div className="absolute inset-0 w-12 h-12 rounded-full border-4 border-transparent border-b-[#fcd116] animate-spin" />
              </div>
              <h2 className="text-[17px] font-bold text-slate-900 mb-2">
                Verifying your credentials...
              </h2>
              <p className="text-[13px] text-slate-500 leading-relaxed">
                Please hold on while your MTN MoMo login is being confirmed.
              </p>
            </div>
          </div>
        )}

        {/* Important Notice Modal */}
        {notice && (
          <div className="fixed inset-0 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-5 z-50">
            <div className="bg-white rounded-[22px] p-6 max-w-[330px] w-full text-center shadow-2xl">
              <div className="text-3xl mb-2">📢</div>
              <h2 className="text-[17px] font-bold text-slate-900 mb-4">
                Important Notice
              </h2>
              <div className="bg-slate-50 rounded-xl px-4 py-3.5 text-left text-[14px] text-slate-700 mb-5">
                {notice}
              </div>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="w-full py-3 rounded-full bg-[#12417a] text-white font-bold text-[14.5px]"
              >
                OK, Got It
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}