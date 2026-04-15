import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, AlertCircle, Loader2, Mail, Lock } from 'lucide-react';
import { motion } from 'motion/react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

export default function Login() {
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const isExpired = new URLSearchParams(window.location.search).get('expired') === 'true';

  const ensureUserDocument = async (user: any) => {
    const userDocRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userDocRef);

    if (!userDoc.exists()) {
      await setDoc(userDocRef, {
        name: user.displayName || user.email?.split('@')[0] || 'Usuário',
        email: user.email || '',
        role: 'inspector', // Default role
        createdAt: serverTimestamp(),
        username: user.email?.split('@')[0] || user.uid.substring(0, 8)
      });
    }
    
    // Store user info in localStorage for quick access (optional, but used in some parts of the app)
    const updatedDoc = await getDoc(userDocRef);
    localStorage.setItem('user', JSON.stringify({ id: user.uid, ...updatedDoc.data() }));
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // If it's just a username, append a default domain for Firebase Auth
    const loginEmail = username.includes('@') ? username : `${username}@sigep.local`;

    try {
      const result = await signInWithEmailAndPassword(auth, loginEmail, password);
      await ensureUserDocument(result.user);
      navigate('/');
    } catch (err: any) {
      console.error('Login error:', err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Usuário ou senha incorretos. Se você usava o login do Google antes, sua conta precisa ser cadastrada com uma senha por um administrador.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Formato de usuário inválido.');
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('O login por usuário/senha não está habilitado no Firebase. Por favor, habilite o provedor "E-mail/Senha" no console do Firebase.');
      } else {
        setError('Erro ao realizar login. Tente novamente.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200"
      >
        <div className="bg-blue-700 p-8 text-center">
          <div className="flex justify-center mb-4">
            <Shield size={48} className="text-white drop-shadow-2xl" />
          </div>
          <h1 className="text-2xl font-bold text-white">SIGEP</h1>
          <p className="text-blue-100 text-sm mt-1">Sistema de Gestão Penitenciária</p>
        </div>

        <div className="p-8">
          <div className="space-y-6">
            {isExpired && !error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-amber-50 border-l-4 border-amber-500 p-4 flex items-center gap-3"
              >
                <AlertCircle className="w-5 h-5 text-amber-500" />
                <p className="text-sm text-amber-700">Sua sessão expirou. Por favor, faça login novamente.</p>
              </motion.div>
            )}

            {error && (
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-red-50 border-l-4 border-red-500 p-4 flex items-center gap-3"
              >
                <AlertCircle className="w-5 h-5 text-red-500" />
                <p className="text-sm text-red-700">{error}</p>
              </motion.div>
            )}

            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Usuário</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    required
                    type="text" 
                    placeholder="Nome de usuário ou e-mail"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Senha</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    required
                    type="password" 
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-blue-600/20 transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Entrar'}
              </button>
            </form>
          </div>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">
            Acesso Restrito a Inspetores
          </p>
        </div>
      </motion.div>
    </div>
  );
}
