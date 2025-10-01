import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const AuthCallback = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const params = new URLSearchParams(location.search);
        const token = params.get('token');

        if (!token) {
          // No token in URL, go home
          navigate('/', { replace: true });
          return;
        }

        // Persist token immediately
        localStorage.setItem('token', token);

        // Optionally, fetch user and persist to speed up UI
        try {
          const res = await fetch('https://codegen-backend-ww10.onrender.com/auth/me', {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });

          if (res.ok) {
            const userData = await res.json();
            localStorage.setItem('user', JSON.stringify(userData));
          } else {
            // Token invalid/expired; clear it
            localStorage.removeItem('token');
            localStorage.removeItem('user');
          }
        } catch (e) {
          console.error('AuthCallback user fetch error:', e);
        }

        // Redirect to homepage (or builder if desired)
        navigate('/', { replace: true });
      } catch (e) {
        console.error('AuthCallback error:', e);
        navigate('/', { replace: true });
      }
    };

    handleCallback();
  }, [location.search, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-300">Signing you in...</p>
      </div>
    </div>
  );
};

export default AuthCallback;