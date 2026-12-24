'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import LoginForm from '@/components/auth/LoginForm';
import type { User } from '@/lib/types';

export default function Home() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      // Already authenticated — skip login and go straight to chat
      router.replace('/chat');
    } else {
      setChecked(true);
    }
  }, [router]);

  const handleLogin = (user: User) => {
    localStorage.setItem('user', JSON.stringify(user));
    router.replace('/chat');
  };

  if (!checked) {
    // Brief spinner while checking auth — prevents flashing the login form
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)]">
        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <LoginForm onLogin={handleLogin} />;
}
