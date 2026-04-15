import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Prisoners from './pages/Prisoners';
import Cells from './pages/Cells';
import Layout from './components/Layout';
import Transfers from './pages/Transfers';
import UnifiedVisits from './pages/UnifiedVisits';
import Reports from './pages/Reports';
import Incidents from './pages/Incidents';
import Inspectors from './pages/Inspectors';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import GlobalErrorHandler from './components/GlobalErrorHandler';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Check if user exists in Firestore
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        
        if (userDoc.exists()) {
          const userData = userDoc.data();
          // Force admin role for owner email
          if (firebaseUser.email === 'jorgerodriguesmartins130@gmail.com' && userData.role !== 'admin') {
            userData.role = 'admin';
            await setDoc(doc(db, 'users', firebaseUser.uid), { role: 'admin' }, { merge: true });
          }
          setUser({ ...firebaseUser, ...userData });
          localStorage.setItem('user', JSON.stringify({ ...firebaseUser, ...userData }));
        } else {
          // Create new user document if it doesn't exist (default to inspector)
          const newUser = {
            name: firebaseUser.displayName || 'Usuário',
            email: firebaseUser.email || '',
            role: firebaseUser.email === 'jorgerodriguesmartins130@gmail.com' ? 'admin' : 'inspector',
            photoUrl: firebaseUser.photoURL || '',
            username: firebaseUser.email ? firebaseUser.email.split('@')[0] : firebaseUser.uid.substring(0, 8),
            createdAt: serverTimestamp()
          };
          await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
          setUser({ ...firebaseUser, ...newUser });
          localStorage.setItem('user', JSON.stringify({ ...firebaseUser, ...newUser }));
        }
      } else {
        setUser(null);
        localStorage.removeItem('user');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <GlobalErrorHandler>
      <Router>
        <Routes>
          <Route 
            path="/login" 
            element={!user ? <Login /> : <Navigate to="/" />} 
          />
          
          <Route 
            path="/" 
            element={user ? <Layout onLogout={handleLogout} /> : <Navigate to="/login" />}
          >
            <Route index element={<Dashboard />} />
            <Route path="prisoners" element={<Prisoners />} />
            <Route path="cells" element={<Cells />} />
            <Route path="incidents" element={<Incidents />} />
            <Route path="transfers" element={<Transfers />} />
            <Route path="visits" element={<UnifiedVisits />} />
            <Route path="reports" element={<Reports />} />
            <Route path="inspectors" element={<Inspectors />} />
            <Route path="profile" element={<Profile />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </GlobalErrorHandler>
  );
}
