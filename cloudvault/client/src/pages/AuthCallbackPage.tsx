import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Cloud } from 'lucide-react';
import { authAPI } from '../services/api';
import { useAuthStore } from '../store';
import toast from 'react-hot-toast';

export default function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  useEffect(() => {
    const token = searchParams.get('token');
    const error = searchParams.get('error');

    if (error) {
      toast.error('Google sign-in failed. Please try again.');
      navigate('/login');
      return;
    }

    if (token) {
      localStorage.setItem('cv_token', token);
      authAPI.getMe()
        .then((res) => {
          setAuth(res.data.data, token);
          toast.success(`Welcome, ${res.data.data.name}!`);
          navigate('/dashboard');
        })
        .catch(() => {
          toast.error('Authentication failed');
          navigate('/login');
        });
    } else {
      navigate('/login');
    }
  }, []);

  return (
    <div className="min-h-screen bg-void flex flex-col items-center justify-center gap-4">
      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent to-neon-purple flex items-center justify-center shadow-neon animate-pulse">
        <Cloud className="w-6 h-6 text-white" />
      </div>
      <p className="text-text-muted text-sm">Signing you in...</p>
      <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
    </div>
  );
}
