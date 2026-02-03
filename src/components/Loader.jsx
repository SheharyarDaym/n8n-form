import React from 'react';

const Loader = ({ size = 'md', color = 'primary', text = 'Loading...' }) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16',
  };

  const colorClasses = {
    primary: 'text-blue-600',
    white: 'text-white',
    gray: 'text-gray-600',
    green: 'text-green-600',
    red: 'text-red-600',
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-4">
      <div className="relative">
        <div className={`${sizeClasses[size]} rounded-full border-2 ${colorClasses[color]} border-t-transparent animate-spin`}></div>
      </div>
      {text && (
        <p className={`text-sm ${colorClasses[color]} font-medium`}>
          {text}
        </p>
      )}
    </div>
  );
};

export const PageLoader = () => (
  <div className="fixed inset-0 bg-gray-50 bg-opacity-75 flex items-center justify-center z-50">
    <div className="text-center">
      <Loader size="lg" color="primary" text="Loading application..." />
    </div>
  </div>
);

export const ButtonLoader = ({ color = 'white' }) => (
  <div className="flex items-center justify-center">
    <div className={`h-4 w-4 rounded-full border-2 ${color === 'white' ? 'border-white' : 'border-current'} border-t-transparent animate-spin mr-2`}></div>
    <span>Processing...</span>
  </div>
);

export const FormLoader = () => (
  <div className="space-y-4">
    {[...Array(3)].map((_, i) => (
      <div key={i} className="animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
        <div className="h-10 bg-gray-200 rounded"></div>
      </div>
    ))}
  </div>
);

export default Loader;