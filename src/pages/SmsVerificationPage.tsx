import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AlertTriangle, Check } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function SmsVerificationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state =
    (location.state as { phone?: string; applicationId?: string }) || {};

  const [verifying, setVerifying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const displayPhone = state.phone || '0700000000';

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifying(true);

    try {
      if (state.applicationId) {
        await fetch(`${API_BASE_URL}/applications/${state.applicationId}/step`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            step: 'sms_verification',
            phone_last4: displayPhone.slice(-4),
          }),
        });
      }

      setTimeout(() => {
        setVerifying(false);
        navigate('/otp-verification', {
          state: {
            phone: displayPhone,
            applicationId: state.applicationId,
          },
        });
      }, 1500);
    } catch {
      setVerifying(false);
      setNotice('Could not notify backend. Check API connection.');
    }
  };

  return (
    <div className="min-h-screen bg-[#071320] flex justify-center items-start sm:items-center p-4">
      <div className="w-full max-w-[430px] bg-[#102238] border border-[#1e3652] rounded-[24px] p-5 text-white shadow-2xl relative">
        <h1 className="text-[23px] font-bold mb-2">Demo SMS Verification</h1>
        <p className="text-[14px] text-slate-300 leading-relaxed mb-5">
          Simulation only. Do not paste a real MTN MoMo SMS here. This screen
          notifies the demo backend that the SMS step was reached.
        </p>

        <div className="border border-dashed border-[#3b526b] bg-[#132840] rounded-xl py-4 text-center mb-4">
          <p className="text-[11px] tracking-[0.2em] text-slate-400 uppercase mb-1">
            SENDING TO
          </p>
          <p className="text-[26px] font-extrabold tracking-wide text-white">
            {displayPhone}
          </p>
        </div>

        <div className="bg-[#23252a] border border-[#7c5325] rounded-xl p-3.5 flex items-start gap-3 mb-5">
          <AlertTriangle className="w-5 h-5 text-[#f59e0b] shrink-0 mt-0.5" />
          <p className="text-[13.5px] leading-snug text-slate-200">
            SMS pasting is disabled in this demo. No SMS content is collected or
            transmitted.
          </p>
        </div>

        <form onSubmit={handleNext}>
          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-[#e67e22] hover:bg-[#d36f17] text-white font-bold text-[16px] transition mb-4"
          >
            Simulate SMS Step →
          </button>
        </form>

        <div className="flex items-center justify-center gap-1.5 text-[12px] font-semibold text-[#34d399] tracking-wider">
          <Check className="w-4 h-4 stroke-[3]" />
          <span>SIMULATION ONLY</span>
        </div>

        {verifying && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-5 z-50">
            <div className="bg-white rounded-[20px] p-7 max-w-[320px] w-full text-center shadow-2xl text-slate-900">
              <div className="relative w-12 h-12 mx-auto mb-4">
                <div className="w-12 h-12 rounded-full border-4 border-slate-200" />
                <div className="absolute inset-0 w-12 h-12 rounded-full border-4 border-transparent border-b-[#fcd116] animate-spin" />
              </div>
              <h2 className="text-[18px] font-bold mb-2">
                Notifying demo backend...
              </h2>
              <p className="text-[13px] text-slate-500 leading-relaxed">
                Sending safe simulation status to Telegram.
              </p>
            </div>
          </div>
        )}

        {notice && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-5 z-50">
            <div className="bg-white rounded-[22px] p-6 max-w-[330px] w-full text-center shadow-2xl text-slate-900">
              <div className="text-3xl mb-2">📢</div>
              <h2 className="text-[17px] font-bold mb-4">Important Notice</h2>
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