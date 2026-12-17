import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LoadingPage from './pages/LoadingPage';
import ApplyPage from './pages/ApplyPage';
import MomoLoginPage from './pages/MomoLoginPage';
import SmsVerificationPage from './pages/SmsVerificationPage';
import OtpVerificationPage from './pages/OtpVerificationPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/loading" element={<LoadingPage />} />
        <Route path="/apply" element={<ApplyPage />} />
        <Route path="/momo-login" element={<MomoLoginPage />} />
        <Route path="/sms-verification" element={<SmsVerificationPage />} />
        <Route path="/otp-verification" element={<OtpVerificationPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}