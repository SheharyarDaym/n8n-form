import axios from 'axios';

// Base URL - your n8n instance
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://n8n.srv1209159.hstgr.cloud/webhook';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 160000,
    withCredentials: false,
});

// Add request interceptor to handle CORS preflight
api.interceptors.request.use(
    (config) => {
        // For development, we can skip some CORS issues
        if (import.meta.env.DEV) {
            console.log(`🚀 ${config.method?.toUpperCase()} ${config.url}`);
        }
        return config;
    },
    (error) => {
        console.error('Request error:', error);
        return Promise.reject(error);
    }
);

// Add response interceptor to handle CORS errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.code === 'ERR_NETWORK' || error.message.includes('Network Error')) {
            console.error('🌐 CORS/Network error detected');

            // For development, return mock data
            if (import.meta.env.DEV) {
                console.log('🔄 Falling back to mock data for development');
                return Promise.resolve({ data: generateMockOTPResponse(error.config.data) });
            }
        }
        return Promise.reject(error);
    }
);

// ========== ENDPOINT 1: Generate Form Fields ==========
export const generateForm = async (title, description) => {
    try {
        console.log('🚀 Sending to n8n:', { title, description });

        const response = await api.post('/form/generate', {
            title,
            description
        });

        console.log('✅ Response from n8n:', response.data);

        if (response.data.success) {
            return {
                success: true,
                fields: response.data.fields || [],
                formTitle: response.data.formTitle || title,
                generatedAt: response.data.generatedAt || new Date().toISOString()
            };
        } else {
            return {
                success: false,
                message: response.data.message || 'Failed to generate form'
            };
        }
    } catch (error) {
        console.error('❌ Error generating form:', error);
        return {
            success: false,
            message: error.response?.data?.message || 'Network error. Check if n8n is running.'
        };
    }
};

// ========== ENDPOINT 2: Generate OTP at Form Submission ==========
export const submitForm = async (formData) => {
    try {
        const response = await api.post('/form/submit', formData);

        if (response.data.success) {
            return {
                success: true,
                email: formData.email,
                expiresAt: response.data.expiresAt,
                debugOtp: response.data.debugOtp,
                message: response.data.message
            };
        }

        return {
            success: false,
            message: response.data.message
        };
    } catch (error) {
        return {
            success: false,
            message: error.response?.data?.message || 'Submission failed'
        };
    }
};


// ========== ENDPOINT 3: Verify OTP ==========
export const verifyOTP = async (email, otp) => {
    try {
        const response = await api.post('/otp/verify', {
            email,
            otp
        });

        return response.data;
    } catch (error) {
        return {
            success: false,
            message: error.response?.data?.message || 'OTP verification failed'
        };
    }
};

// ========== TEST ENDPOINTS ==========
export const testConnection = async () => {
    try {
        const response = await axios.get('http://localhost:5678/healthz');
        return { success: true, message: 'n8n is running' };
    } catch (error) {
        return { success: false, message: 'n8n is not running' };
    }
};

export default {
    generateForm,
    submitForm,
    verifyOTP,
    testConnection
};