import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MomoLogo } from '../components/Brand';

export default function LoadingPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/apply', { replace: true });
    }, 1800);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0b3363] via-[#10427c] to-[#0d386b] text-white flex justify-center items-center">
      <div className="w-full max-w-[430px] min-h-screen flex flex-col items-center justify-center px-6 text-center">
        <div className="mb-7">
          <MomoLogo size="lg" />
        </div>

        {/* Spinner */}
        <div className="relative w-16 h-16 mb-7">
          <div className="w-16 h-16 rounded-full border-4 border-white/20" />
          <div className="absolute inset-0 w-16 h-16 rounded-full border-4 border-transparent border-b-[#fcd116] animate-spin" />
        </div>

        <h2 className="text-[20px] font-bold mb-2">Setting things up...</h2>
        <p className="text-[14px] text-blue-200/80 max-w-[280px] leading-relaxed mb-12">
          Preparing your loan application. This will only take a moment.
        </p>

        {/* Progress Line */}
        <div className="w-64 h-1 bg-white/10 rounded-full overflow-hidden">
          <div className="w-full h-full bg-[#fcd116] rounded-full animate-pulse" />
        </div>
      </div>
    </div>
  );
}