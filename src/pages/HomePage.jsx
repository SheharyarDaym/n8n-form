import React from 'react';
import Step1Form from '../components/Step1Form';

const HomePage = () => {
  return (
    <div>
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          AI-Powered Form Builder
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Describe what form you need, and our AI will generate it for you. 
          Customize the generated fields, submit the form, and verify via OTP.
        </p>
      </div>
      <Step1Form />
    </div>
  );
};

export default HomePage;