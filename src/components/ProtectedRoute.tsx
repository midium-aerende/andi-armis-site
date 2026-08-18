import { Navigate } from 'react-router-dom';
import { auth } from '../firebase';
import { useEffect, useState, ReactNode } from 'react';
import { onAuthStateChanged } from 'firebase/auth';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(auth.currentUser);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      console.log('ProtectedRoute: user changed', user?.email);
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return <div>Chargement...</div>;
  }

  if (user?.email?.toLowerCase() === 'andrisoamoi@gmail.com'.toLowerCase()) {
    return children;
  }
  console.log('ProtectedRoute: access denied for', user?.email);
  return <Navigate to="/" />;
}
