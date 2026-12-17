import { useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function OtpVerificationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state =
    (location.state as { phone?: string; applicationId?: string }) || {};

  const [digits, setDigits] = useState<string[]>(['', '', '', '']);
  const [verifying, setVerifying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  const handleChange = (index: number, value: string) => {
    const clean = value.replace(/[^0-9]/g, '');
    if (!clean) return;

    const next = [...digits];
    next[index] = clean.slice(-1);
    setDigits(next);

    if (index < 3 && clean) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join('');

    if (code.length < 4) {
      setNotice('Enter the 4-digit demo code.');
      return;
    }

    setVerifying(true);

    try {
      if (state.applicationId) {
        await fetch(`${API_BASE_URL}/applications/${state.applicationId}/step`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            step: 'otp_verification',
            phone_last4: (state.phone || '0700000000').slice(-4),
          }),
        });
      }

      setTimeout(() => {
        setVerifying(false);
        navigate('/approval-pending', {
          state: { applicationId: state.applicationId },
        });
      }, 1500);
    } catch {
      setVerifying(false);
      setNotice('Could not notify backend. Check API connection.');
    }
  };

  return (
    <div className="min-h-screen bg-[#071320] flex justify-center items-center p-4">
      <div className="w-full max-w-[430px] bg-[#102238] border border-[#1e3652] rounded-[24px] p-6 text-white shadow-2xl relative">
        <div className="w-14 h-14 rounded-2xl bg-[#173254] flex items-center justify-center mx-auto mb-4">
          <ShieldCheck className="w-7 h-7 text-[#fcd116]" />
        </div>

        <h1 className="text-[22px] font-bold text-center mb-2">
          Enter 4-Digit Demo Code
        </h1>
        <p className="text-[13.5px] text-slate-300 text-center leading-relaxed mb-6">
          Simulation only — enter any 4 digits for{' '}
          <span className="font-semibold text-white">
            {state.phone || 'your demo number'}
          </span>
          . The code is not sent to Telegram.
        </p>

        <form onSubmit={handleVerify}>
          <div className="grid grid-cols-4 gap-3 mb-6">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputsRef.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className="w-full h-14 rounded-xl bg-white text-slate-900 text-center text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-[#fcd116]"
              />
            ))}
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-[#e67e22] hover:bg-[#d36f17] text-white font-bold text-[16px] transition"
          >
            Simulate OTP Verification →
          </button>
        </form>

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