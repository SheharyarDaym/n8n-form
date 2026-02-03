import React, { useState, useEffect } from 'react';
import { useFormFlow } from '../hooks/useFormFlow';
import { useNavigate } from 'react-router-dom';

const OTPVerificationPage = () => {
  const navigate = useNavigate();
  const { otpInfo, verifyAndSubmit, resendOTP, loading } = useFormFlow();

  const [otp, setOtp] = useState('');
  
  // Timer for OTP validity / expiration
  const [expiryTimer, setExpiryTimer] = useState(600); // 10 minutes
  
  // Timer for resend cooldown
  const [resendTimer, setResendTimer] = useState(0);   // 0 = can resend immediately
  const [canResend, setCanResend] = useState(true);

  const OTP_EXPIRY_SECONDS = 600;
  const RESEND_COOLDOWN_SECONDS = 60;

  // Redirect if no active OTP session
  useEffect(() => {
    const otpEmail = localStorage.getItem('otpEmail');
    if (!otpEmail) {
      navigate('/', { replace: true });
    }
  }, [navigate]);

  // Countdown: OTP expiry timer
  useEffect(() => {
    if (expiryTimer <= 0) return;

    const interval = setInterval(() => {
      setExpiryTimer((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Countdown: Resend cooldown timer
  useEffect(() => {
    if (resendTimer <= 0) {
      setCanResend(true);
      return;
    }

    const interval = setInterval(() => {
      setResendTimer((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [resendTimer]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      alert('Please enter a 6-digit OTP');
      return;
    }
    await verifyAndSubmit(otp);
  };

  const handleResend = async () => {
    if (!canResend || loading) return;

    const { success } = await resendOTP();

    if (success) {
      // After successful resend → start 60-second cooldown for next resend
      setResendTimer(RESEND_COOLDOWN_SECONDS);
      setCanResend(false);
      setOtp(''); // clear previous input

      // Optional: reset expiry timer if your backend always gives a fresh 10 min OTP
      // setExpiryTimer(OTP_EXPIRY_SECONDS);
    }
  };

  if (!otpInfo) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-8">
        <div className="text-center mb-8">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4">
            <svg
              className="h-8 w-8 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Verify Your Email</h1>
          <p className="text-gray-600 mt-2">
            We sent a 6-digit code to{' '}
            <span className="font-semibold text-blue-600">{otpInfo.email}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Enter Verification Code
            </label>
            <div className="flex space-x-3 justify-center">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <input
                  key={index}
                  type="text"
                  maxLength={1}
                  value={otp[index] || ''}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '');
                    const otpArray = otp.split('');
                    otpArray[index] = value || '';
                    setOtp(otpArray.join(''));

                    if (value && index < 5) {
                      document.getElementById(`otp-${index + 1}`)?.focus();
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !otp[index] && index > 0) {
                      document.getElementById(`otp-${index - 1}`)?.focus();
                    }
                  }}
                  id={`otp-${index}`}
                  className="w-14 h-14 text-center text-2xl font-bold border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
                />
              ))}
            </div>

            <div className="mt-4 text-center space-y-1">
              <p className="text-sm text-gray-600">
                Code expires in:{' '}
                <span className="font-mono font-bold">{formatTime(expiryTimer)}</span>
              </p>
              {resendTimer > 0 && (
                <p className="text-xs text-gray-500">
                  You can resend in {formatTime(resendTimer)}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 px-4 rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {loading ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Verifying...
              </>
            ) : (
              'Verify & Submit Form'
            )}
          </button>

          {/* Resend section */}
          {canResend ? (
            <button
              type="button"
              onClick={handleResend}
              disabled={loading}
              className="w-full py-3 px-4 border-2 border-gray-300 rounded-xl text-gray-700 font-medium hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Resend Code
            </button>
          ) : (
            <div className="w-full py-3 px-4 text-center text-gray-500 font-medium bg-gray-50 rounded-xl">
              Resend available in {formatTime(resendTimer)}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default OTPVerificationPage;