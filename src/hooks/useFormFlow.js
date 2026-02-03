import { useState, useEffect } from 'react';
import { generateForm, submitForm, verifyOTP } from '../services/api';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export const useFormFlow = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState(null);
  const [generatedFields, setGeneratedFields] = useState([]);
  const [otpInfo, setOtpInfo] = useState(null);

  // Load persisted state once on mount
  useEffect(() => {
    console.log('🔄 useFormFlow: Loading initial state from localStorage');

    const savedFormData = localStorage.getItem('formData');
    const savedFields = localStorage.getItem('generatedFields');
    const savedSubmissionData = localStorage.getItem('formSubmissionData');
    const otpEmail = localStorage.getItem('otpEmail');

    if (savedFormData) {
      setFormData(JSON.parse(savedFormData));
    }

    if (savedFields) {
      setGeneratedFields(JSON.parse(savedFields));
    }

    if (otpEmail) {
      setOtpInfo({ email: otpEmail });
      setCurrentStep(3);
    } else if (savedSubmissionData) {
      setCurrentStep(2);
    }
  }, []);

  // ── Step 1: Generate form from AI ──
  const createFormFromAI = async (title, description) => {
    setLoading(true);
    try {
      const result = await generateForm(title, description);

      if (!result?.success) {
        toast.error(result?.message || 'Failed to generate form');
        return { success: false, message: result?.message };
      }

      const fields = Array.isArray(result.fields) ? result.fields : [];

      setFormData({ title, description });
      setGeneratedFields(fields);
      setCurrentStep(2);

      localStorage.setItem('generatedFields', JSON.stringify(fields));
      localStorage.setItem('formData', JSON.stringify({ title, description }));

      toast.success('Form generated successfully!');
      navigate('/form-builder');

      return { success: true, fields };
    } catch (error) {
      console.error('Error generating form:', error);
      toast.error('Something went wrong. Please try again.');
      return { success: false, message: error.message };
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: Update fields in builder ──
  const updateFormFields = (fields) => {
    setGeneratedFields(fields);
    localStorage.setItem('generatedFields', JSON.stringify(fields));
  };

  // ── Submit form + request OTP (initial or resend) ──
  const submitFormAndRequestOTP = async (formValues, isResend = false) => {
    setLoading(true);

    try {
      if (!formValues?.email) {
        toast.error('Email is required');
        return { success: false, message: 'Email is required' };
      }

      const payload = {
        ...formValues,
        isResend,
        formTitle: formData?.title,
        generatedFields,
      };

      const result = await submitForm(payload);

      if (!result?.success) {
        toast.error(result?.message || 'Submission failed');
        return { success: false, message: result?.message };
      }

      // Only set OTP info and navigate on **initial** submission
      if (!isResend) {
        setOtpInfo({ email: formValues.email });
        setCurrentStep(3);
        localStorage.setItem('otpEmail', formValues.email);
        localStorage.setItem('formSubmissionData', JSON.stringify(payload));

        navigate('/verify-otp');
      }

      toast.success(isResend ? 'New OTP sent!' : 'OTP sent to your email');

      if (result.debugOtp) {
        console.log('🧪 TEST OTP:', result.debugOtp);
      }

      return { success: true };
    } catch (error) {
      console.error('Error submitting form:', error);
      toast.error('Something went wrong. Please try again.');
      return { success: false, message: error.message };
    } finally {
      setLoading(false);
    }
  };

  // ── Resend OTP (does NOT navigate) ──
  const resendOTP = async () => {
    setLoading(true);

    try {
      const raw = localStorage.getItem('formSubmissionData');
      if (!raw) {
        toast.error('Session expired. Please start over.');
        return { success: false, message: 'No submission data found' };
      }

      const payload = JSON.parse(raw);

      // Force isResend = true for resend calls
      const result = await submitForm({
        ...payload,
        isResend: true,
      });

      if (!result?.success) {
        toast.error(result?.message || 'Failed to resend OTP');
        return { success: false, message: result?.message };
      }

      toast.success('New OTP sent!');

      if (result.debugOtp) {
        console.log('🧪 TEST OTP (resend):', result.debugOtp);
      }

      return { success: true };
    } catch (error) {
      console.error('Error resending OTP:', error);
      toast.error('Failed to resend OTP. Please try again.');
      return { success: false, message: error.message };
    } finally {
      setLoading(false);
    }
  };

  // ── Verify OTP and complete submission ──
  const verifyAndSubmit = async (otp) => {
    setLoading(true);

    try {
      const email = localStorage.getItem('otpEmail');
      if (!email) {
        toast.error('Session expired. Please start over.');
        return;
      }

      const result = await verifyOTP(email, otp);

      if (result?.success) {
        toast.success('Form submitted successfully!');
        localStorage.clear();
        setCurrentStep(1);
        setOtpInfo(null);
        navigate('/');
      } else {
        toast.error(result?.message || 'Invalid OTP');
      }
    } catch (error) {
      console.error('Error verifying OTP:', error);
      toast.error('Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Reset everything ──
  const resetForm = () => {
    setFormData(null);
    setGeneratedFields([]);
    setOtpInfo(null);
    setCurrentStep(1);

    localStorage.removeItem('generatedFields');
    localStorage.removeItem('formData');
    localStorage.removeItem('formSubmissionData');
    localStorage.removeItem('otpEmail');

    navigate('/');
  };

  return {
    loading,
    currentStep,
    formData,
    generatedFields,
    otpInfo,
    createFormFromAI,
    updateFormFields,
    submitFormAndRequestOTP,
    verifyAndSubmit,
    resendOTP,
    resetForm,
    setCurrentStep,
  };
};