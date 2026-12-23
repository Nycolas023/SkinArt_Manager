import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, setAuthSession } from '../../services/api';
import './Login.css';

function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  // Dados dos usuários de teste
  const testUsers = [
    {
      email: 'admin@studiopiercing.com',
      password: 'admin123',
      role: 'admin',
      name: 'Administrador'
    },
    {
      email: 'tatuador@studiopiercing.com',
      password: 'tattoo123',
      role: 'tatuador',
      name: 'Tatuador Principal'
    },
    {
      email: 'recepcao@studiopiercing.com',
      password: 'recep123',
      role: 'recepcao',
      name: 'Atendente'
    }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const payload = {
      LOGIN_USUARIO: email,
      SENHA_USUARIO: password,
    };

    try {
      let data = null;
      let role = 'admin';

      try {
        data = await apiRequest('/Auth/loginAdmin', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        role = 'admin';
      } catch {
        data = await apiRequest('/Auth/loginTatuador', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        role = 'tatuador';
      }

      if (data && data.Token) {
        const userName = data.Usuario?.NOME_USUARIO || data.Usuario?.LOGIN_USUARIO || email;
        setAuthSession(data.Token, data.Usuario, role);
        onLogin(role, userName);
        navigate('/dashboard');
      } else {
        throw new Error('Resposta inválida do servidor');
      }
    } catch (err) {
      setError(err.message || 'Usuário ou senha inválidos');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestLogin = (testUser) => {
    setEmail(testUser.email);
    setPassword(testUser.password);
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h2>SkinArt Manager</h2>
          <p>Painel Administrativo</p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Usuário / E-mail</label>
            <input
              type="text"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com ou usuário"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Senha</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button 
            type="submit" 
            className="login-button"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="spinner"></span> Carregando...
              </>
            ) : (
              'Entrar'
            )}
          </button>
        </form>

        <div className="test-logins">
          <h4>Logins de Teste:</h4>
          
          <button
            type="button"
            className="test-button admin"
            onClick={() => handleTestLogin(testUsers[0])}
          >
            Admin
          </button>
          
          <button
            type="button"
            className="test-button tattoo"
            onClick={() => handleTestLogin(testUsers[1])}
          >
            Tatuador
          </button>
        </div>

        <div className="login-footer">
          <p>© {new Date().getFullYear()} SkinArt Manager</p>
          <a href="/forgot-password" className="forgot-password">
            Esqueceu sua senha?
          </a>
        </div>
      </div>
    </div>
  );
}

export default Login;